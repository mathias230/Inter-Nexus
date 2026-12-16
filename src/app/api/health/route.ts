import { NextResponse } from 'next/server';
import { isSupabaseServerConfigured } from '@/lib/supabase/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseServerConfigured(),
    cloudinaryConfigured: Boolean(
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
        ((process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) ||
          process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET)
    ),
  });
}
