
/* =========================================
   MORETHANONEDESIGN
   UNIVERSAL MEDIA STORAGE
   ========================================= */

import { supabase } from './supabase-client.js';

import {
    validateMedia,
    prepareMediaForPlatform,
    PLATFORM_REQUIREMENTS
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


const SUPPORTED_POST_TYPES = [
    'image',
    'carousel',
    'reel',
    'story',
    'text',
    'video',
    'link'
];



/* =========================================
   FILE EXTENSION
   ========================================= */

function getExtension(file) {

    const extension =
        FILE_EXTENSIONS[file.type];

    if (!extension) {
        throw new Error(
            'Unsupported file format.'
        );
    }

    return extension;
}


/* =========================================
   VALIDATE POST TYPE
   ========================================= */

function validatePostType(postType) {

    if (
        !SUPPORTED_POST_TYPES.includes(postType)
    ) {
        throw new Error(
            `Unsupported post type: ${postType}`
        );
    }
}


/* =========================================
   CURRENT USER
   ========================================= */

async function getCurrentUser() {

    const { data, error } =
        await supabase.auth.getUser();

    if (error || !data?.user) {
        throw new Error(
            'Authentication required.'
        );
    }

    return data.user;
}


/* =========================================
   UPLOAD FILE
   ========================================= */

async function uploadFile(file, path) {

    const { error } =
        await supabase.storage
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
   REMOVE STORAGE FILES
   ========================================= */

async function removeFiles(paths) {

    const uniquePaths = [
        ...new Set(paths.filter(Boolean))
    ];

    if (uniquePaths.length === 0) {
        return;
    }

    const { error } =
        await supabase.storage
            .from(BUCKET)
            .remove(uniquePaths);

    if (error) {
        throw new Error(error.message);
    }
}


/* =========================================
   CREATE PLATFORM VERSION METADATA
   ========================================= */

function createVersionMetadata(
    uploaded,
    prepared,
    postType
) {

    return {

        ...uploaded,

        platform: prepared.platform,

        post_type: postType,

        kind: prepared.kind,

        converted:
            Boolean(prepared.converted),

        resized:
            Boolean(prepared.resized),

        padded:
            Boolean(prepared.padded),

        width:
            prepared.width ?? null,

        height:
            prepared.height ?? null,

        original_width:
            prepared.originalWidth ?? null,

        original_height:
            prepared.originalHeight ?? null,

        aspect_ratio:
            prepared.aspectRatio ?? null,

        duration:
            prepared.duration ?? null,

        quality:
            prepared.quality ?? null,

        warnings:
            prepared.warnings || []
    };
}


/* =========================================
   PREPARE PLATFORM VERSIONS
   ========================================= */

async function preparePlatformVersions(
    file,
    platforms,
    postType
) {

    const preparedVersions = {};

    const selectedPlatforms = [
        ...new Set(platforms || [])
    ];

    for (const platform of selectedPlatforms) {

        // Platforms that are not implemented
        // yet retain their original media.

        if (!PLATFORM_REQUIREMENTS[platform]) {
            continue;
        }

        preparedVersions[platform] =
            await prepareMediaForPlatform(
                file,
                platform,
                postType
            );
    }

    return preparedVersions;
}


/* =========================================
   UPLOAD MEDIA
   ========================================= */

export async function uploadMedia(
    file,
    platforms = [],
    postType = 'image'
) {

    validatePostType(postType);

    const metadata =
        validateMedia(file);

    const user =
        await getCurrentUser();

    const mediaId =
        crypto.randomUUID();

    const basePath =
        `${user.id}/${mediaId}`;

    const uploadedPaths = [];

    const versions = {};

    try {

        /* =================================
           PREPARE PLATFORM VERSIONS
           ================================= */

        const preparedVersions =
            await preparePlatformVersions(
                file,
                platforms,
                postType
            );


        /* =================================
           UPLOAD ORIGINAL FILE
           ================================= */

        const originalPath =
            `${basePath}/originals/original.${getExtension(file)}`;

        const original =
            await uploadFile(
                file,
                originalPath
            );

        uploadedPaths.push(
            original.path
        );


        /* =================================
           UPLOAD PLATFORM VERSIONS
           ================================= */

        for (
            const [platform, prepared]
            of Object.entries(preparedVersions)
        ) {

            /* =============================
               REUSE ORIGINAL FILE
               ============================= */

            if (!prepared.converted) {

                versions[platform] =
                    createVersionMetadata(
                        original,
                        prepared,
                        postType
                    );

                continue;
            }


            /* =============================
               UPLOAD CONVERTED FILE
               ============================= */

            const processedFile =
                prepared.processed;

            const extension =
                getExtension(processedFile);

            const fileName =
                metadata.kind === 'video'
                    ? 'video'
                    : 'image';

            const platformPath =
                `${basePath}/${platform}/${postType}/${fileName}.${extension}`;

            const uploaded =
                await uploadFile(
                    processedFile,
                    platformPath
                );

            uploadedPaths.push(
                uploaded.path
            );

            versions[platform] =
                createVersionMetadata(
                    uploaded,
                    prepared,
                    postType
                );
        }


        /* =================================
           PRIMARY MEDIA PATH
           ================================= */

        // Preserve compatibility with the
        // existing Instagram Publisher.

        const primaryVersion =
            versions.instagram ||
            Object.values(versions)[0] ||
            null;

        const primaryPath =
            primaryVersion?.path ||
            original.path;


        /* =================================
           COLLECT MEDIA WARNINGS
           ================================= */

        const warnings = [
            ...new Set(
                Object.values(versions)
                    .flatMap(
                        version =>
                            version.warnings || []
                    )
            )
        ];


        /* =================================
           RETURN MEDIA OBJECT
           ================================= */

        return {

            id: mediaId,

            kind: metadata.kind,

            name: file.name,

            type: file.type,

            size: file.size,

            post_type: postType,

            path: primaryPath,

            width:
                primaryVersion?.width ?? null,

            height:
                primaryVersion?.height ?? null,

            duration:
                primaryVersion?.duration ?? null,

            aspect_ratio:
                primaryVersion?.aspect_ratio ?? null,

            original,

            versions,

            warnings
        };

    } catch (error) {

        /* =================================
           CLEAN UP FAILED UPLOAD
           ================================= */

        try {

            await removeFiles(
                uploadedPaths
            );

        } catch (cleanupError) {

            console.error(
                'Media cleanup failed:',
                cleanupError
            );
        }

        throw error;
    }
}


/* =========================================
   UPLOAD MULTIPLE MEDIA FILES
   ========================================= */

export async function uploadMultipleMedia(
    files,
    platforms = [],
    postType = 'image'
) {

    validatePostType(postType);

    const mediaFiles =
        Array.from(files || []);

    const results = [];

    try {

        // Sequential uploads preserve carousel
        // order and reduce browser memory usage.

        for (const file of mediaFiles) {

            const media =
                await uploadMedia(
                    file,
                    platforms,
                    postType
                );

            results.push(media);
        }

        return results;

    } catch (error) {

        /* =================================
           CLEAN UP PREVIOUS UPLOADS
           ================================= */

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

    if (
        typeof path !== 'string' ||
        !path ||
        path.includes('..')
    ) {
        throw new Error(
            'Invalid media path.'
        );
    }

    const { data, error } =
        await supabase.storage
            .from(BUCKET)
            .createSignedUrl(
                path,
                expiresIn
            );

    if (error || !data?.signedUrl) {
        throw new Error(
            error?.message ||
            'Could not generate media URL.'
        );
    }

    return data.signedUrl;
}


/* =========================================
   GET PLATFORM MEDIA
   ========================================= */

export function getPlatformMedia(
    media,
    platform,
    postType = null
) {

    const version =
        media?.versions?.[platform];

    if (!version) {
        return null;
    }

    if (
        postType &&
        version.post_type !== postType
    ) {
        return null;
    }

    return version;
}


/* =========================================
   GET ORIGINAL MEDIA
   ========================================= */

export function getOriginalMedia(media) {

    if (!media) {
        return null;
    }

    if (media.original?.path) {
        return media.original;
    }

    // Support older media objects.

    if (media.path) {

        return {

            path: media.path,

            name: media.name || null,

            type: media.type || null,

            size: media.size || null
        };
    }

    return null;
}


/* =========================================
   GET MEDIA PATH
   ========================================= */

export function getMediaPath(
    media,
    platform = null,
    postType = null
) {

    if (!media) {
        return null;
    }

    if (platform) {

        const version =
            getPlatformMedia(
                media,
                platform,
                postType
            );

        if (version?.path) {
            return version.path;
        }

        // Do not silently use an incompatible
        // version when a post type is required.

        if (postType) {
            return null;
        }
    }

    return (
        media.path ||
        media.original?.path ||
        null
    );
}


/* =========================================
   GET MEDIA METADATA
   ========================================= */

export function getMediaMetadata(
    media,
    platform = null
) {

    if (!media) {
        return null;
    }

    const version =
        platform
            ? getPlatformMedia(media, platform)
            : null;

    const source =
        version || media;

    return {

        kind:
            source.kind ||
            media.kind ||
            null,

        width:
            source.width ?? null,

        height:
            source.height ?? null,

        duration:
            source.duration ?? null,

        aspect_ratio:
            source.aspect_ratio ?? null,

        size:
            source.size ?? null,

        type:
            source.type ?? null,

        post_type:
            source.post_type ||
            media.post_type ||
            null,

        warnings:
            source.warnings || []
    };
}


/* =========================================
   COLLECT MEDIA FILE PATHS
   ========================================= */

function collectMediaPaths(media) {

    const paths = new Set();

    if (media?.path) {
        paths.add(media.path);
    }

    if (media?.original?.path) {
        paths.add(
            media.original.path
        );
    }

    for (
        const version of
        Object.values(media?.versions || {})
    ) {

        if (version?.path) {
            paths.add(version.path);
        }
    }

    return [...paths];
}


/* =========================================
   DELETE MEDIA FILES
   ========================================= */

export async function deleteMedia(media) {

    const user =
        await getCurrentUser();

    const files =
        collectMediaPaths(media);

    if (files.length === 0) {
        return;
    }

    /* =====================================
       OWNERSHIP VALIDATION
       ===================================== */

    for (const path of files) {

        if (

            typeof path !== 'string' ||

            !path.startsWith(
                `${user.id}/`
            ) ||

            path.includes('..')

        ) {

            throw new Error(
                'You do not have permission ' +
                'to delete this file.'
            );
        }
    }

    await removeFiles(files);
}


/* =========================================
   DELETE MULTIPLE MEDIA ITEMS
   ========================================= */

export async function deleteMultipleMedia(
    mediaItems
) {

    const results = [];

    for (const media of mediaItems || []) {

        try {

            await deleteMedia(media);

            results.push({

                id: media.id,

                success: true
            });

        } catch (error) {

            results.push({

                id: media.id,

                success: false,

                error: error.message
            });
        }
    }

    return results;
}
