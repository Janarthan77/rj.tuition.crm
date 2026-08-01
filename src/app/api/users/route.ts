import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const roleParam = searchParams.get('role');

    const ownerId = resolveOwnerId(decoded);
    const whereClause: any = {};

    if (roleParam) {
      whereClause.role = roleParam;
    }

    if (decoded.role === 'admin' || decoded.role === 'student') {
      if (ownerId) {
        whereClause.OR = [
          { ownerId: ownerId },
          { ownerId: null }
        ];
      }
    } else if (decoded.role === 'parent') {
      if (roleParam === 'student') {
        const parent = await prisma.parent.findFirst({
          where: {
            OR: [
              { userId: decoded.id as string },
              { id: decoded.id as string },
              { User: { id: decoded.id as string } }
            ]
          },
          include: { students: { select: { id: true, userId: true } } }
        });
        const parentStudentUserIds = parent ? parent.students.map(s => s.userId).filter(Boolean) : [];
        const parentStudentIds = parent ? parent.students.map(s => s.id) : [];

        whereClause.AND = [
          ownerId ? { OR: [{ ownerId: ownerId }, { ownerId: null }] } : {},
          {
            OR: [
              { id: { in: parentStudentUserIds as string[] } },
              { studentProfile: { id: { in: parentStudentIds } } }
            ]
          }
        ];
      } else if (ownerId) {
        whereClause.OR = [
          { ownerId: ownerId },
          { ownerId: null }
        ];
      }
    } else if (decoded.role === 'teacher') {
      if (roleParam === 'student') {
        const teacherBatches = await prisma.batch.findMany({
          where: { teacherId: decoded.id as string },
          select: { id: true }
        });
        const teacherBatchIds = teacherBatches.map(b => b.id);

        whereClause.AND = [
          ownerId ? { OR: [{ ownerId: ownerId }, { ownerId: null }] } : {},
          {
            OR: [
              { studentProfile: { teacherId: decoded.id as string } },
              { studentProfile: { Batches: { some: { OR: [{ teacherId: decoded.id as string }, { id: { in: teacherBatchIds } }] } } } },
              { Batches: { some: { OR: [{ teacherId: decoded.id as string }, { id: { in: teacherBatchIds } }] } } }
            ]
          }
        ];
      } else if (ownerId) {
        whereClause.OR = [
          { ownerId: ownerId },
          { ownerId: null }
        ];
      }
    } else if (decoded.role === 'superadmin') {
      const queryOwnerId = searchParams.get('ownerId');
      if (queryOwnerId) {
        whereClause.ownerId = queryOwnerId;
      }
    }

    let users: any[] = [];
    try {
      users = await prisma.user.findMany({
        where: whereClause,
        include: {
          features: true,
          Batches: {
            include: {
              Subject: true,
              Students: true
            }
          },
          students: true,
          studentProfile: {
            include: {
              Parent: {
                include: {
                  User: {
                    select: { id: true, email: true, mobile: true, name: true }
                  }
                }
              },
              Batches: true,
              Documents: true
            }
          },
          parentProfile: {
            include: {
              students: true
            }
          },
          _count: {
            select: { students: true, Batches: true }
          }
        },
        orderBy: { name: 'asc' }
      });
    } catch (dbErr: any) {
      console.warn('Deep include failed in GET /api/users, falling back to simple query:', dbErr.message);
      users = await prisma.user.findMany({
        where: whereClause,
        include: {
          studentProfile: {
            include: {
              Batches: true
            }
          },
          parentProfile: {
            include: {
              students: true
            }
          },
          Batches: true
        },
        orderBy: { name: 'asc' }
      });
    }

    return NextResponse.json({ users });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try {
      decoded = await verifyAuth(request);
    } catch (e) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const callerRole = decoded.role as string;
    if (callerRole !== 'superadmin' && callerRole !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Only admins can create users.' }, { status: 403 });
    }

    const body = await request.json();
    const { 
      name, 
      email, 
      mobile, 
      password, 
      role, 
      plan, 
      dob, 
      address, 
      parentName, 
      parentPhone, 
      parentEmail, 
      batchId,
      documents,
      studentIds,
      baseSalary,
      allowance,
      paymentMode,
      qualification,
      performanceNotes
    } = body;

    if (!name || !email || !mobile || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);

    let assignedOwnerId = resolveOwnerId(decoded);
    if (decoded.role === 'superadmin' && body.ownerId) {
      assignedOwnerId = body.ownerId;
    }

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        mobile,
        password: hashedPassword,
        role,
        ownerId: assignedOwnerId,
        plan: plan || 'Pro Plan',
        planStartDate: startDate,
        planEndDate: endDate,
        baseSalary: baseSalary !== undefined ? parseFloat(baseSalary) : 25000,
        allowance: allowance !== undefined ? parseFloat(allowance) : 2000,
        paymentMode: paymentMode || 'Bank Transfer',
        qualification: qualification || 'M.Sc / B.Ed',
        address: address || '',
        performanceNotes: performanceNotes || 'Teacher meets curriculum standards with strong academic performance.',
      },
    });

    if (role === 'student') {
      let parentId = null;
      if (body.existingParentId) {
        parentId = body.existingParentId;
      } else if (parentName) {
        const targetMobile = parentPhone || mobile || '9876543210';
        let existingParent = await prisma.parent.findFirst({
          where: {
            OR: [
              { mobile: targetMobile },
              { name: parentName }
            ]
          }
        });

        if (existingParent) {
          parentId = existingParent.id;
          await prisma.parent.update({
            where: { id: existingParent.id },
            data: { name: parentName, mobile: targetMobile }
          });
        } else {
          const parentEmailAddr = parentEmail?.trim() || `parent.${Date.now()}@tuition.com`;
          let parentUser = await prisma.user.findUnique({ where: { email: parentEmailAddr } });

          if (!parentUser) {
            const hashedPassword = await bcrypt.hash('Parent@123', 10);
            parentUser = await prisma.user.create({
              data: {
                name: parentName,
                email: parentEmailAddr,
                mobile: targetMobile,
                password: hashedPassword,
                role: 'parent',
                ownerId: assignedOwnerId,
                address: address || ''
              }
            });
          }

          const newParentRecord = await prisma.parent.create({
            data: {
              name: parentName,
              mobile: targetMobile,
              userId: parentUser.id
            }
          });
          parentId = newParentRecord.id;
        }
      }

      const targetBatchIds = Array.isArray(body.batchIds) ? body.batchIds : (body.batchId ? [body.batchId] : []);

      const createdStudent = await prisma.student.create({
        data: {
          student_name: name,
          class_name: address || 'Standard 10',
          admission_date: dob || new Date().toISOString().split('T')[0],
          userId: newUser.id,
          parentId: parentId,
          Batches: targetBatchIds.length > 0 ? { connect: targetBatchIds.map((bId: string) => ({ id: bId })) } : undefined
        }
      });

      if (Array.isArray(documents) && documents.length > 0) {
        await prisma.document.createMany({
          data: documents.map((doc: any) => ({
            title: doc.name || doc.title || 'Document',
            url: doc.url || '#',
            type: doc.type || 'Identity / Academic',
            student_id: createdStudent.id
          }))
        });
      }
    } else if (role === 'parent') {
      const parent = await prisma.parent.create({
        data: {
          name,
          mobile,
          userId: newUser.id
        }
      });

      if (Array.isArray(studentIds) && studentIds.length > 0) {
        await prisma.student.updateMany({
          where: { id: { in: studentIds } },
          data: { parentId: parent.id }
        });
      }
    } else if (role === 'teacher') {
      const targetBatchIds = Array.isArray(body.batchIds) ? body.batchIds : (batchId ? [batchId] : []);
      if (targetBatchIds.length > 0) {
        await prisma.batch.updateMany({
          where: { id: { in: targetBatchIds } },
          data: { teacherId: newUser.id }
        });
      }
    }

    const fullUser = await prisma.user.findUnique({
      where: { id: newUser.id },
      include: {
        features: true,
        Batches: {
          include: {
            Subject: true,
            Students: true
          }
        },
        students: true,
        studentProfile: {
          include: {
            Parent: {
              include: {
                User: {
                  select: { id: true, email: true, mobile: true, name: true }
                }
              }
            },
            Batches: true,
            Documents: true
          }
        },
        parentProfile: {
          include: {
            students: {
              include: {
                Fee: true
              }
            }
          }
        },
        _count: {
          select: { students: true, teachers: true, Batches: true }
        }
      }
    });

    const { password: _, ...userWithoutPassword } = (fullUser || newUser);
    return NextResponse.json({ user: userWithoutPassword }, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
