
/* =========================================
   MORETHANONEDESIGN — MEDIA STORAGE
   ========================================= */

import { supabase } from './supabase-client.js';

import {
    validateMedia,
    prepareMediaForPlatform
} from './media-processor.js';


/* =========================================
   STORAGE CONFIGURATION
   ========================================= */

const BUCKET = 'social-media';

const FILE_EXTENSIONS = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/quicktime': 'mov'
};


/* =========================================
   FILE EXTENSION
   ========================================= */

function getExtension(file) {
    const extension = FILE_EXTENSIONS[file.type];

    if (!extension) {
        throw new Error('Unsupported file format.');
    }

    return extension;
}


/* =========================================
   CURRENT USER
   ========================================= */

async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user) {
        throw new Error('Authentication required.');
    }

    return data.user;
}


/* =========================================
   UPLOAD FILE
   ========================================= */

async function uploadFile(file, path) {
    const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, {
            contentType: file.type,
            cacheControl: '3600',
            upsert: false
        });

    if (error) {
        throw new Error(error.message);
    }

    return {
        path,
        name: file.name,
        type: file.type,
        size: file.size
    };
}


/* =========================================
   UPLOAD MEDIA WITH PLATFORM VERSIONS
   ========================================= */

export async function uploadMedia(
    file,
    platforms = []
) {
    const metadata = validateMedia(file);
    const user = await getCurrentUser();

    const mediaId = crypto.randomUUID();

    const basePath = `${user.id}/${mediaId}`;

    const uploadedPaths = [];
    const versions = {};
    const preparedVersions = {};

    try {

        // Prepare platform-specific files.

        for (const platform of new Set(platforms)) {
            if (
                platform === 'instagram' &&
                metadata.kind === 'image'
            ) {
                preparedVersions[platform] =
                    await prepareMediaForPlatform(
                        file,
                        platform
                    );
            }
        }


        // Upload the original file.

        const originalPath =
            `${basePath}/originals/original.${getExtension(file)}`;

        const original = await uploadFile(
            file,
            originalPath
        );

        uploadedPaths.push(original.path);


        // Upload platform-specific versions.

        for (const [platform, prepared] of Object.entries(
            preparedVersions
        )) {

            if (!prepared.converted) {
                versions[platform] = {
                    ...original,
                    converted: false,
                    width: prepared.width,
                    height: prepared.height
                };

                continue;
            }

            const processedFile = prepared.processed;

            const platformPath =
                `${basePath}/${platform}/image.${getExtension(processedFile)}`;

            const uploaded = await uploadFile(
                processedFile,
                platformPath
            );

            uploadedPaths.push(uploaded.path);

            versions[platform] = {
                ...uploaded,
                converted: true,
                width: prepared.width,
                height: prepared.height
            };
        }


        // Keep the existing path field compatible
        // with the current Instagram Publisher.

        const primaryPath =
            versions.instagram?.path || original.path;


        return {
            id: mediaId,
            kind: metadata.kind,
            name: file.name,
            path: primaryPath,
            original,
            versions
        };

    } catch (error) {

        // Remove uploaded files if processing fails.

        if (uploadedPaths.length > 0) {
            const { error: cleanupError } =
                await supabase.storage
                    .from(BUCKET)
                    .remove(uploadedPaths);

            if (cleanupError) {
                console.error(
                    'Media cleanup failed:',
                    cleanupError
                );
            }
        }

        throw error;
    }
}


/* =========================================
   UPLOAD MULTIPLE MEDIA FILES
   ========================================= */

export async function uploadMultipleMedia(
    files,
    platforms = []
) {
    const results = [];

    try {
        for (const file of files) {
            const media = await uploadMedia(
                file,
                platforms
            );

            results.push(media);
        }

        return results;

    } catch (error) {
        for (const media of results) {
            try {
                await deleteMedia(media);
            } catch (cleanupError) {
                console.error(
                    'Media cleanup failed:',
                    cleanupError
                );
            }
        }

        throw error;
    }
}


/* =========================================
   CREATE TEMPORARY MEDIA URL
   ========================================= */

export async function getMediaUrl(
    path,
    expiresIn = 3600
) {
    const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path, expiresIn);

    if (error) {
        throw new Error(error.message);
    }

    return data.signedUrl;
}


/* =========================================
   GET PLATFORM MEDIA
   ========================================= */

export function getPlatformMedia(
    media,
    platform
) {
    return media.versions?.[platform] || null;
}


/* =========================================
   DELETE MEDIA FILES
   ========================================= */

export async function deleteMedia(media) {
    const user = await getCurrentUser();

    const paths = new Set();

    if (media.path) {
        paths.add(media.path);
    }

    if (media.original?.path) {
        paths.add(media.original.path);
    }

    for (const version of Object.values(
        media.versions || {}
    )) {
        if (version.path) {
            paths.add(version.path);
        }
    }

    const files = [...paths];

    if (files.length === 0) {
        return;
    }

    for (const path of files) {
        if (
            !path.startsWith(`${user.id}/`) ||
            path.includes('..')
        ) {
            throw new Error(
                'You do not have permission to delete this file.'
            );
        }
    }

    const { error } = await supabase.storage
        .from(BUCKET)
        .remove(files);

    if (error) {
        throw new Error(error.message);
    }
}
