import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id },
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
          select: { students: true, teachers: true, Batches: true }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (decoded.role !== 'superadmin' && decoded.id !== id) {
      if (decoded.role === 'admin' && user.ownerId === decoded.id) {
        // allowed
      } else {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const callerRole = (decoded.role as string);
    if (callerRole !== 'superadmin' && callerRole !== 'admin') { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }

    const { id } = await context.params;
    const body = await request.json();
    const { 
      name, 
      email, 
      mobile, 
      role, 
      isActive, 
      plan,
      baseSalary,
      allowance,
      paymentMode,
      qualification,
      address,
      performanceNotes,
      dob,
      parentName,
      parentPhone,
      parentEmail,
      batchId,
      documents
    } = body;

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (email !== undefined) dataToUpdate.email = email;
    if (mobile !== undefined) dataToUpdate.mobile = mobile;
    if (role !== undefined) dataToUpdate.role = role;
    if (isActive !== undefined) dataToUpdate.isActive = isActive;
    if (plan !== undefined) {
      dataToUpdate.plan = plan;

      const existingUser = await prisma.user.findUnique({ where: { id } });
      if (existingUser && existingUser.plan !== plan) {
        const startDate = new Date();
        const endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);
        dataToUpdate.planStartDate = startDate;
        dataToUpdate.planEndDate = endDate;
      }
    }

    if (baseSalary !== undefined) dataToUpdate.baseSalary = parseFloat(baseSalary);
    if (allowance !== undefined) dataToUpdate.allowance = parseFloat(allowance);
    if (paymentMode !== undefined) dataToUpdate.paymentMode = paymentMode;
    if (qualification !== undefined) dataToUpdate.qualification = qualification;
    if (address !== undefined) dataToUpdate.address = address;
    if (performanceNotes !== undefined) dataToUpdate.performanceNotes = performanceNotes;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    // Update studentProfile if user is a student
    const existingStudent = await prisma.student.findUnique({
      where: { userId: id },
      include: { Documents: true }
    });

    if (existingStudent) {
      const studentUpdate: any = {};
      if (name !== undefined) studentUpdate.student_name = name;
      if (address !== undefined) studentUpdate.class_name = address;
      if (dob !== undefined) studentUpdate.admission_date = dob;

      if (body.batchIds !== undefined || batchId !== undefined) {
        const idsToSet = Array.isArray(body.batchIds) ? body.batchIds : (batchId ? [batchId] : []);
        studentUpdate.Batches = { set: idsToSet.map((bId: string) => ({ id: bId })) };
      }

      if (body.existingParentId) {
        studentUpdate.parentId = body.existingParentId;
      } else if (parentName !== undefined || parentPhone !== undefined) {
        if (existingStudent.parentId) {
          const updatedParent = await prisma.parent.update({
            where: { id: existingStudent.parentId },
            data: {
              ...(parentName !== undefined && { name: parentName }),
              ...(parentPhone !== undefined && { mobile: parentPhone || mobile || '' })
            }
          });

          if (updatedParent.userId) {
            await prisma.user.update({
              where: { id: updatedParent.userId },
              data: {
                ...(parentName !== undefined && { name: parentName }),
                ...(parentPhone !== undefined && { mobile: parentPhone || mobile || '' }),
                ...(parentEmail !== undefined && { email: parentEmail })
              }
            });
          }
        } else if (parentName) {
          const targetMobile = parentPhone || mobile || '9876543210';
          const parentEmailAddr = parentEmail?.trim() || `${parentName.toLowerCase().replace(/\s+/g, '')}@parent.com`;
          let parentUser = await prisma.user.findUnique({ where: { email: parentEmailAddr } });

          if (!parentUser) {
            const hashedPassword = await bcrypt.hash('Parent@123', 10);
            parentUser = await prisma.user.create({
              data: {
                name: parentName,
                email: parentEmailAddr,
                mobile: targetMobile,
                password: hashedPassword,
                role: 'parent'
              }
            });
          }

          const newParent = await prisma.parent.create({
            data: {
              name: parentName,
              mobile: targetMobile,
              userId: parentUser.id
            }
          });
          studentUpdate.parentId = newParent.id;
        }
      }

      await prisma.student.update({
        where: { id: existingStudent.id },
        data: studentUpdate
      });

      if (Array.isArray(documents)) {
        await prisma.document.deleteMany({ where: { student_id: existingStudent.id } });
        if (documents.length > 0) {
          await prisma.document.createMany({
            data: documents.map((doc: any) => ({
              title: doc.name || doc.title || 'Document',
              url: doc.url || '#',
              type: doc.type || 'Identity / Academic',
              student_id: existingStudent.id
            }))
          });
        }
      }
    }

    // Update parentProfile if user is a parent
    const existingParent = await prisma.parent.findUnique({
      where: { userId: id }
    });

    if (existingParent) {
      await prisma.parent.update({
        where: { id: existingParent.id },
        data: {
          ...(name !== undefined && { name }),
          ...(mobile !== undefined && { mobile })
        }
      });

      if (Array.isArray(body.studentIds)) {
        await prisma.student.updateMany({
          where: { parentId: existingParent.id },
          data: { parentId: null }
        });
        if (body.studentIds.length > 0) {
          await prisma.student.updateMany({
            where: { id: { in: body.studentIds } },
            data: { parentId: existingParent.id }
          });
        }
      }
    }

    const currentRole = role !== undefined ? role : (updatedUser.role || '');
    if (currentRole === 'teacher' && (body.batchIds !== undefined || batchId !== undefined)) {
      const targetBatchIds = Array.isArray(body.batchIds) ? body.batchIds : (batchId ? [batchId] : []);
      await prisma.batch.updateMany({
        where: { teacherId: id },
        data: { teacherId: null }
      });
      if (targetBatchIds.length > 0) {
        await prisma.batch.updateMany({
          where: { id: { in: targetBatchIds } },
          data: { teacherId: id }
        });
      }
    }

    const fullUser = await prisma.user.findUnique({
      where: { id },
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

    const { password: _, ...userWithoutPassword } = (fullUser || updatedUser);
    return NextResponse.json({ user: userWithoutPassword });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: error.message || 'Failed to update user' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PATCH(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const callerRole = (decoded.role as string);
    if (callerRole !== 'superadmin' && callerRole !== 'admin') { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }

    const { id } = await context.params;

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isOwner = targetUser.role === 'admin';

    const usersToDelete = await prisma.user.findMany({
      where: isOwner
        ? { OR: [{ id }, { ownerId: id }] }
        : { id },
      select: { id: true }
    });
    const userIds = usersToDelete.map(u => u.id);

    const batches = await prisma.batch.findMany({
      where: { ownerId: id },
      select: { id: true }
    });
    const batchIds = batches.map(b => b.id);

    let allStudentIds: string[] = [];
    if (isOwner) {
      const [byBatch, byTeacher, byUserId] = await Promise.all([
        batchIds.length > 0
          ? prisma.student.findMany({
              where: { Batches: { some: { id: { in: batchIds } } } },
              select: { id: true }
            })
          : [],
        prisma.student.findMany({
          where: { teacherId: { in: userIds } },
          select: { id: true }
        }),
        prisma.student.findMany({
          where: { userId: { in: userIds } },
          select: { id: true }
        }),
      ]);
      const seen = new Set<string>();
      for (const s of [...byBatch, ...byTeacher, ...byUserId]) seen.add(s.id);
      allStudentIds = Array.from(seen);
    } else {
      const students = await prisma.student.findMany({
        where: { userId: { in: userIds } },
        select: { id: true }
      });
      allStudentIds = students.map(s => s.id);
    }

    const parentWhere = isOwner
      ? {
          OR: [
            { userId: { in: userIds } },
            ...(allStudentIds.length > 0
              ? [{ students: { some: { id: { in: allStudentIds } } } }]
              : [])
          ]
        }
      : { userId: { in: userIds } };

    const parents = await prisma.parent.findMany({
      where: parentWhere,
      select: { id: true }
    });
    const parentIds = parents.map(p => p.id);

    let examIds: string[] = [];
    if (batchIds.length > 0) {
      const exams = await prisma.exam.findMany({
        where: { batchId: { in: batchIds } },
        select: { id: true }
      });
      examIds = exams.map(e => e.id);
    }

    const ops: any[] = [];

    if (allStudentIds.length > 0) {
      ops.push(prisma.fee.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.testResult.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.attendance.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.homework.deleteMany({ where: { student_id: { in: allStudentIds } } }));
      ops.push(prisma.homeworkSubmission.deleteMany({ where: { studentId: { in: allStudentIds } } }));
      ops.push(prisma.document.deleteMany({ where: { student_id: { in: allStudentIds } } }));
    }

    if (batchIds.length > 0) {
      if (examIds.length > 0) {
        ops.push(prisma.testResult.deleteMany({ where: { test_id: { in: examIds } } }));
        ops.push(prisma.exam.deleteMany({ where: { id: { in: examIds } } }));
      }
      ops.push(prisma.note.deleteMany({ where: { batchId: { in: batchIds } } }));
      ops.push(prisma.homeworkAssignment.deleteMany({ where: { batchId: { in: batchIds } } }));
      ops.push(prisma.attendance.deleteMany({ where: { batchId: { in: batchIds } } }));
    }

    if (parentIds.length > 0) {
      ops.push(prisma.student.updateMany({
        where: { parentId: { in: parentIds } },
        data: { parentId: null }
      }));
    }

    ops.push(prisma.student.updateMany({
      where: { teacherId: { in: userIds } },
      data: { teacherId: null }
    }));

    ops.push(prisma.batch.updateMany({
      where: { teacherId: { in: userIds } },
      data: { teacherId: null }
    }));

    if (batchIds.length > 0 && allStudentIds.length > 0) {
      for (const batchId of batchIds) {
        ops.push(prisma.batch.update({
          where: { id: batchId },
          data: { Students: { set: [] } }
        }));
      }
    }

    ops.push(prisma.user.updateMany({
      where: { ownerId: { in: userIds } },
      data: { ownerId: null }
    }));

    if (allStudentIds.length > 0) {
      ops.push(prisma.student.deleteMany({ where: { id: { in: allStudentIds } } }));
    }
    if (parentIds.length > 0) {
      ops.push(prisma.parent.deleteMany({ where: { id: { in: parentIds } } }));
    }
    if (batchIds.length > 0) {
      ops.push(prisma.batch.deleteMany({ where: { id: { in: batchIds } } }));
    }

    ops.push(prisma.tuitionSettings.deleteMany({ where: { ownerId: { in: userIds } } }));
    ops.push(prisma.transaction.deleteMany({ where: { userId: { in: userIds } } }));
    ops.push(prisma.note.deleteMany({ where: { uploadedBy: { in: userIds } } }));
    ops.push(prisma.notification.deleteMany({ where: { user_id: { in: userIds } } }));
    ops.push(prisma.userFeature.deleteMany({ where: { userId: { in: userIds } } }));

    ops.push(prisma.user.deleteMany({ where: { id: { in: userIds } } }));

    await prisma.$transaction(ops);

    return NextResponse.json({
      success: true,
      deleted: {
        users: userIds.length,
        students: allStudentIds.length,
        batches: batchIds.length,
        parents: parentIds.length,
      }
    });
  } catch (error: any) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete user' }, { status: 500 });
  }
}
