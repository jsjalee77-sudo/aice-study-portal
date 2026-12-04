import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getCurrentUser, type UserRole } from '@/lib/auth';

const VALID_ROLES: UserRole[] = ['PENDING', 'BASIC', 'ASSO', 'ADMIN'];

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '관리자 권한이 필요합니다.' },
        { status: 403 }
      );
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC'
    );

    return NextResponse.json({ users: rows }, { status: 200 });
  } catch (error) {
    console.error('Admin GET users error:', error);
    return NextResponse.json(
      { error: '회원 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '관리자 권한이 필요합니다.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const userId = Number(body.userId);
    const role = body.role as UserRole;

    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        { error: '유효하지 않은 회원 ID입니다.' },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json(
        { error: '유효하지 않은 권한 등급입니다.' },
        { status: 400 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, userId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: '해당 회원을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: '회원 등급이 업데이트되었습니다.', userId, role },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin PATCH user error:', error);
    return NextResponse.json(
      { error: '회원 등급 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
