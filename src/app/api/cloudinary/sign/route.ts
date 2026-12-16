import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Supabase no está configurado en el servidor.' },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Debes iniciar sesión para subir archivos.' },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('status, role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.status !== 'approved') {
      return NextResponse.json(
        { error: 'Tu cuenta aún debe ser aprobada por el Admin para subir archivos.' },
        { status: 403 }
      );
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName) {
      return NextResponse.json(
        { error: 'Falta NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME en .env.local' },
        { status: 500 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawFolder = typeof body.folder === 'string' ? body.folder : 'interxi-fc';
    const sanitizedFolder = rawFolder.replace(/[^a-zA-Z0-9/_-]/g, '') || 'interxi-fc';
    const isVideo = body.resourceType === 'video';
    const isSmallCrest =
      sanitizedFolder.includes('avatars') || sanitizedFolder.includes('opponents');

    // Incoming transformation compresses the stored asset on Cloudinary to save quota
    const transformation = isVideo
      ? 'c_limit,w_1280,h_720,q_auto:eco,f_mp4'
      : isSmallCrest
      ? 'c_limit,w_800,h_800,q_auto:good,f_webp'
      : 'c_limit,w_1600,h_1600,q_auto:good,f_webp';

    if (apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const paramsToSign = `folder=${sanitizedFolder}&timestamp=${timestamp}&transformation=${transformation}${apiSecret}`;
      const signature = crypto
        .createHash('sha1')
        .update(paramsToSign)
        .digest('hex');

      return NextResponse.json({
        mode: 'signed',
        cloudName,
        apiKey,
        timestamp,
        signature,
        folder: sanitizedFolder,
        transformation,
      });
    }

    if (uploadPreset) {
      return NextResponse.json({
        mode: 'unsigned',
        cloudName,
        uploadPreset,
        folder: sanitizedFolder,
      });
    }

    return NextResponse.json(
      {
        error:
          'Configura CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET (o NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET) en .env.local',
      },
      { status: 500 }
    );
  } catch (err) {
    console.error('Cloudinary sign error:', err);
    return NextResponse.json(
      { error: 'Error interno al firmar la subida.' },
      { status: 500 }
    );
  }
}
