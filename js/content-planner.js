
/* =========================================
   MORETHANONEDESIGN
   UNIVERSAL CONTENT PLANNER
   ========================================= */

import { supabase } from './services/supabase-client.js';

import { requireAuth } from './services/auth-guard.js';

import {
    validateMedia,
    getPlatformRequirements,
    prepareMediaForPlatform
} from './services/media-processor.js';

import {
    uploadMultipleMedia,
    deleteMedia
} from './services/media-storage.js';


const $ = selector =>
    document.querySelector(selector);


/* =========================================
   CONFIGURATION
   ========================================= */

const POST_TYPES = {
    text: {label:'Text', minItems:0,maxItems:0,kinds:[],accept:'',title:'No media',hint:'Text only.'},
    link: {label:'Link', minItems:0,maxItems:0,kinds:[],accept:'',title:'No media',hint:'Website link only.'},
    video: {label:'Video', minItems:1,maxItems:1,kinds:['video'],accept:'.mp4',title:'Upload video',hint:'Select one MP4 video.'},

    image: {
        label: 'Single Image',
        minItems: 1,
        maxItems: 1,
        kinds: ['image'],
        accept: '.png,.jpg,.jpeg,.webp',
        title: 'Upload image',
        hint: 'Select one PNG, JPG or WebP image.'
    },

    carousel: {
        label: 'Carousel',
        minItems: 2,
        maxItems: 10,
        kinds: ['image'],
        accept: '.png,.jpg,.jpeg,.webp',
        title: 'Upload carousel images',
        hint: 'Select 2–10 images. Images are prepared for the selected platform.'
    },

    reel: {
        label: 'Reel',
        minItems: 1,
        maxItems: 1,
        kinds: ['video'],
        accept: '.mp4',
        title: 'Upload reel',
        hint: 'Select one MP4 video. Vertical 9:16 is recommended.'
    },

    story: {
        label: 'Story',
        minItems: 1,
        maxItems: 1,
        kinds: ['image', 'video'],
        accept: '.png,.jpg,.jpeg,.webp,.mp4',
        title: 'Upload story',
        hint: 'Select one image or MP4 video. Images are prepared at 1080 × 1920 pixels.'
    }
};


/* =========================================
   STATE
   ========================================= */

const state = {

    posts: [],

    month: new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
    ),

    view: 'calendar',

    media: [],

    files: [],

    postType: 'image',

    user: null,

    busy: false,

    editorLocked: false,

    refreshing: false,

    fileValidationId: 0
};


/* =========================================
   GENERAL HELPERS
   ========================================= */

const esc = value =>
    String(value ?? '').replace(
        /[&<>"']/g,
        character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[character])
    );


const isoDate = date =>
    `${date.getFullYear()}-${String(
        date.getMonth() + 1
    ).padStart(2, '0')}-${String(
        date.getDate()
    ).padStart(2, '0')}`;


function localDateTime(value) {

    if (!value) return 'Not scheduled';

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return 'Invalid date';
    }

    return date.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
    });
}


function statusText(status) {

    return ({
        draft: 'Draft',
        scheduled: 'Scheduled',
        publishing: 'Publishing',
        published: 'Published',
        failed: 'Failed'
    })[status] || status;
}


function postTypeText(type) {

    return POST_TYPES[type]?.label ||
        'Unspecified';
}


function inferPostType(post) {

    if (POST_TYPES[post?.post_type]) {
        return post.post_type;
    }

    const media = post?.media || [];

    if (
        media.length > 1 &&
        media.every(item => item.kind === 'image')
    ) {
        return 'carousel';
    }

    if (
        media.length === 1 &&
        media[0].kind === 'video'
    ) {
        return 'reel';
    }

    return 'image';
}


function getSelectedPlatforms() {

    return [
        ...$('#post-form').querySelectorAll(
            '[name=platform]:checked'
        )
    ].map(input => input.value);
}


function getCurrentPost() {

    const id =
        $('#post-form').elements.id.value;

    return state.posts.find(
        post => post.id === id
    );
}


function livePlatform(platforms, type = state.postType) {
    if (platforms.length !== 1) return null;
    if (platforms[0] === 'facebook') return 'facebook';
    if (platforms[0] === 'instagram' && ['image','carousel','reel','story'].includes(type)) return 'instagram';
    return null;
}
function platformName(platform) { return platform === 'facebook' ? 'Facebook' : 'Instagram'; }
function isInstagramOnly(platforms) {

    return (
        platforms.length === 1 &&
        platforms[0] === 'instagram'
    );
}


/* =========================================
   NOTIFICATIONS
   ========================================= */

function notify(message, error = false) {

    const notice = $('#cp-notice');

    notice.textContent = message;

    notice.hidden = false;

    notice.classList.toggle(
        'error',
        error
    );
}


function editorNotice(message, error = false) {

    const notice =
        $('#cp-editor-notice');

    notice.textContent = message;

    notice.hidden = false;

    notice.classList.toggle(
        'error',
        error
    );

    if (!$('#post-dialog').open) {
        notify(message, error);
    }
}


function clearEditorNotice() {

    const notice =
        $('#cp-editor-notice');

    notice.hidden = true;

    notice.textContent = '';

    notice.classList.remove('error');
}


/* =========================================
   POST PERMISSIONS
   ========================================= */

function editable(post) {

    if (!post) return true;

    return (

        ['draft', 'scheduled']
            .includes(post.status) &&

        !post.facebook_post_id && !post.facebook_video_id && !post.facebook_publish_attempted_at &&
        !(post.facebook_photo_ids?.length) &&
        !post.instagram_media_id &&

        !post.instagram_container_id &&

        !post.instagram_publish_attempted_at &&

        !(
            Array.isArray(
                post.instagram_child_containers
            ) &&
            post.instagram_child_containers.length
        )
    );
}


/* =========================================
   STATISTICS
   ========================================= */

function renderStats() {

    const counts = {

        draft: 0,

        scheduled: 0,

        publishing: 0,

        published: 0,

        failed: 0
    };

    state.posts.forEach(post => {

        if (post.status in counts) {
            counts[post.status]++;
        }
    });

    $('#cp-stats').innerHTML =
        Object.entries(counts)
            .map(([status, count]) => `

                <div class="cp-stat">

                    <strong>${count}</strong>

                    <span>
                        ${esc(statusText(status))}
                    </span>

                </div>

            `).join('');
}


/* =========================================
   CALENDAR
   ========================================= */

function renderCalendar() {

    const month = state.month;

    $('#month-title').textContent =
        month.toLocaleDateString('en-GB', {
            month: 'long',
            year: 'numeric'
        });

    const first = new Date(
        month.getFullYear(),
        month.getMonth(),
        1
    );

    const offset =
        (first.getDay() + 6) % 7;

    const start = new Date(first);

    start.setDate(
        start.getDate() - offset
    );

    let html = '';

    for (let index = 0; index < 42; index++) {

        const date = new Date(start);

        date.setDate(
            start.getDate() + index
        );

        const key = isoDate(date);

        const today =
            key === isoDate(new Date());

        const posts = state.posts.filter(post => {

            const publicationDate =
                post.scheduled_at ||
                post.published_at;

            return (

                publicationDate &&

                isoDate(
                    new Date(publicationDate)
                ) === key
            );
        });

        html += `

            <div class="cp-day
                ${date.getMonth() !== month.getMonth()
                    ? 'outside'
                    : ''}
                ${today ? 'today' : ''}">

                <div class="cp-date">
                    ${date.getDate()}
                </div>

                ${posts.map(post => `

                    <button
                        type="button"
                        class="cp-pill ${esc(post.status)}"
                        data-open="${esc(post.id)}"
                        title="${esc(post.title)}">

                        <span>
                            ${esc(post.title)}
                        </span>

                        <small>
                            ${esc(
                                postTypeText(
                                    inferPostType(post)
                                )
                            )}
                        </small>

                    </button>

                `).join('')}

            </div>
        `;
    }

    $('#cp-calendar').innerHTML = html;
}


/* =========================================
   POSTS LIST
   ========================================= */

function renderList() {

    const filter =
        $('#post-filter').value;

    const posts = state.posts.filter(
        post =>
            filter === 'all' ||
            post.status === filter
    );

    $('#cp-post-list').innerHTML =

        posts.length

            ? posts.map(post => `

                <article class="cp-post">

                    <div class="cp-post-information">

                        <h3>
                            ${esc(post.title)}
                        </h3>

                        <div class="cp-post-badges">

                            <span class="cp-type-badge">
                                ${esc(
                                    postTypeText(
                                        inferPostType(post)
                                    )
                                )}
                            </span>

                            <span class="cp-status-badge ${esc(post.status)}">
                                ${esc(
                                    statusText(post.status)
                                )}
                            </span>

                        </div>

                        <p>

                            ${esc(
                                (post.platforms || [])
                                    .join(' · ')
                            )}

                            ·

                            ${(post.media || []).length}
                            media file(s)

                        </p>

                        <p>

                            ${esc(
                                localDateTime(
                                    post.published_at ||
                                    post.scheduled_at
                                )
                            )}

                        </p>

                        ${post.status === 'publishing'
                            ? `
                                <p class="cp-processing-message">

                                    ${(post.instagram_publish_attempted_at || post.facebook_publish_attempted_at)
                                        ? 'Publication awaiting confirmation.'
                                        : 'Publication is in progress.'}

                                </p>
                            `
                            : ''
                        }

                        ${(post.facebook_publish_error || post.publish_error)
                            ? `
                                <p class="cp-post-error">
                                    ${esc((post.facebook_publish_error || post.publish_error))}
                                </p>
                            `
                            : ''
                        }

                    </div>


                    <div class="cp-post-actions">

                        <button
                            type="button"
                            data-open="${esc(post.id)}">

                            ${editable(post)
                                ? 'Edit'
                                : 'View'}

                        </button>

                        ${editable(post)
                            ? `

                                <button
                                    type="button"
                                    data-remove="${esc(post.id)}">

                                    Delete

                                </button>

                            `
                            : ''
                        }

                    </div>

                </article>

            `).join('')

            : `

                <div class="cp-empty">

                    No posts found.
                    Create your first post!

                </div>

            `;
}


/* =========================================
   MAIN RENDER
   ========================================= */

function render() {

    renderStats();

    renderCalendar();

    renderList();

    $('#calendar-view').hidden =
        state.view !== 'calendar';

    $('#list-view').hidden =
        state.view !== 'list';

    document.querySelectorAll('[data-view]')
        .forEach(button => {

            button.classList.toggle(
                'selected',
                button.dataset.view === state.view
            );
        });
}


/* =========================================
   LOAD POSTS
   ========================================= */

async function load() {

    const { data, error } =
        await supabase
            .from('social_posts')
            .select('*')
            .order('created_at', {
                ascending: false
            });

    if (error) {
        throw error;
    }

    state.posts = data || [];

    render();
}


/* =========================================
   MEDIA HELPERS
   ========================================= */

function getInstagramPath(media) {

    return (

        media?.versions?.instagram?.path ||

        media?.path ||

        ''
    );
}


function platformPath(media, platform) {
    return platform === 'facebook' ? media?.versions?.facebook?.path || '' : getInstagramPath(media);
}
function isFacebookReady(media, postType) {
    const v = media?.versions?.facebook;
    if (!v || v.post_type !== postType || v.kind !== media.kind || !v.path) return false;
    const req = getPlatformRequirements('facebook', postType);
    if (!req.allowedKinds.includes(media.kind)) return false;
    if (media.kind === 'image') {
        return /\.jpe?g$/i.test(v.path) && Number.isFinite(v.width) && Number.isFinite(v.height) && v.width > 0 && v.height > 0 &&
            (postType !== 'story' || (v.width === 1080 && v.height === 1920));
    }
    return media.kind === 'video' && /\.mp4$/i.test(v.path) && Number.isFinite(v.duration) && v.duration > 0;
}
function platformReady(media, type, platform) {
    return platform === 'facebook' ? isFacebookReady(media,type) : isInstagramReady(media,type);
}
function validMediaOwnership(media, ownerId, platform = 'instagram') {

    const path =
        platformPath(media, platform);

    return (

        typeof path === 'string' &&

        path.startsWith(`${ownerId}/`) &&

        !path.includes('..') && !path.includes('\\')
    );
}


function isInstagramReady(media, postType) {

    const path =
        getInstagramPath(media);

    const version =
        media?.versions?.instagram;

    if (!path) return false;

    /* =====================================
       SINGLE IMAGE
       ===================================== */

    if (postType === 'image') {

        return (

            media.kind === 'image' &&

            /\.jpe?g$/i.test(path) &&

            (
                !version?.post_type ||
                version.post_type === 'image'
            )
        );
    }

    /* =====================================
       CAROUSEL
       ===================================== */

    if (postType === 'carousel') {

        return (

            media.kind === 'image' &&

            /\.jpe?g$/i.test(path) &&

            version?.post_type === 'carousel' &&

            version.width === 1080 &&

            version.height === 1350
        );
    }

    /* =====================================
       REEL
       ===================================== */

    if (postType === 'reel') {

        return (

            media.kind === 'video' &&

            /\.mp4$/i.test(path) &&

            version?.post_type === 'reel' &&

            Number.isFinite(version.duration)
        );
    }

    /* =====================================
       STORY
       ===================================== */

    if (postType === 'story') {

        if (media.kind === 'image') {

            return (

                /\.jpe?g$/i.test(path) &&

                version?.post_type === 'story' &&

                version.width === 1080 &&

                version.height === 1920
            );
        }

        if (media.kind === 'video') {

            return (

                /\.mp4$/i.test(path) &&

                version?.post_type === 'story' &&

                Number.isFinite(version.duration)
            );
        }
    }

    return false;
}


/* =========================================
   MEDIA DESCRIPTIONS
   ========================================= */

function formatFileSize(bytes) {

    if (!Number.isFinite(bytes)) {
        return '';
    }

    if (bytes >= 1024 * 1024) {

        return `${(
            bytes / (1024 * 1024)
        ).toFixed(1)} MB`;
    }

    return `${Math.round(
        bytes / 1024
    )} KB`;
}


function getMediaDescription(media) {

    const version =
        media.versions?.[getSelectedPlatforms()[0]] || media.versions?.instagram;

    const source =
        version || media;

    const parts = [];

    parts.push(
        media.kind === 'video'
            ? 'Video'
            : 'Image'
    );

    const type =
        media.original?.type ||
        media.type;

    if (type) {

        parts.push(
            type.split('/').pop().toUpperCase()
        );
    }

    if (source.width && source.height) {

        parts.push(
            `${source.width} × ${source.height}`
        );
    }

    if (Number.isFinite(source.duration)) {

        parts.push(
            `${source.duration.toFixed(1)} sec`
        );
    }

    if (
        isInstagramReady(
            media,
            state.postType
        )
    ) {

        parts.push('Instagram ready');
    }
    if (isFacebookReady(media, state.postType)) {
        parts.push('Facebook ready');
    }

    return parts.join(' · ');
}


/* =========================================
   RENDER MEDIA LIST
   ========================================= */

function renderMedia() {

    const root = $('#media-list');

    const existing = state.media.map(
        (media, index) => `

            <div class="cp-media-item">

                <div class="cp-media-information">

                    <strong>
                        ${esc(media.name)}
                    </strong>

                    <small>
                        ${esc(
                            getMediaDescription(media)
                        )}
                    </small>

                    ${getSelectedPlatforms().some(p => livePlatform([p]) && !platformReady(media, state.postType, p))
                        ? `
                            <small class="cp-media-warning">

                                Re-upload required before
                                publication on the selected platform.

                            </small>
                        `
                        : ''
                    }

                    ${(media.warnings || [])
                        .map(warning => `

                            <small class="cp-media-warning">
                                ${esc(warning)}
                            </small>

                        `).join('')
                    }

                </div>

                <button
                    type="button"
                    data-media-remove="${index}"
                    ${state.editorLocked ? 'disabled' : ''}>

                    Remove

                </button>

            </div>

        `
    );


    const selected = state.files.map(
        (item, index) => `

            <div class="cp-media-item cp-media-pending">

                <div class="cp-media-information">

                    <strong>
                        ${esc(item.file.name)}
                    </strong>

                    <small>

                        ${esc(
                            formatFileSize(item.file.size)
                        )}

                        · Ready to upload

                    </small>

                    ${(item.warnings || [])
                        .map(warning => `

                            <small class="cp-media-warning">
                                ${esc(warning)}
                            </small>

                        `).join('')
                    }

                </div>

                <button
                    type="button"
                    data-file-remove="${index}"
                    ${state.editorLocked ? 'disabled' : ''}>

                    Remove

                </button>

            </div>

        `
    );

    root.innerHTML = [
        ...existing,
        ...selected
    ].join('');

    renderMediaCount();
}


/* =========================================
   MEDIA COUNT
   ========================================= */

function renderMediaCount() {

    const config =
        POST_TYPES[state.postType];

    const count =
        state.media.length +
        state.files.length;

    $('#cp-media-count').textContent =
        `${count} / ${config.maxItems} media files`;

    $('#cp-media-count').classList.toggle(
        'complete',

        count >= config.minItems &&
        count <= config.maxItems
    );
}


/* =========================================
   UPDATE POST TYPE INTERFACE
   ========================================= */

function updatePostTypeUI() {

    const config =
        POST_TYPES[state.postType];

    const form = $('#post-form');

    const input = $('#post-media');

    const isStory =
        state.postType === 'story';

    const instagramOnly =
        Boolean(livePlatform(getSelectedPlatforms()));

    $('.cp-upload-section').hidden = config.maxItems === 0;
    input.disabled = state.editorLocked || config.maxItems === 0;

    input.accept =
        config.accept;

    input.multiple =
        config.maxItems > 1;

    $('#cp-media-title').textContent =
        config.title;

    $('#cp-media-hint').textContent =
        config.hint;

    $('#cp-caption-field').hidden =
        isStory && instagramOnly;

    $('#cp-story-caption-hint').hidden =
        !(isStory && instagramOnly);

    form.elements.caption.disabled =
        state.editorLocked ||
        (isStory && instagramOnly);

    document.querySelectorAll(
        '.cp-type-option'
    ).forEach(option => {

        const radio =
            option.querySelector('input');

        option.classList.toggle(
            'selected',
            radio.checked
        );
    });

    renderMediaCount();

    updatePlatformUI();
}


/* =========================================
   UPDATE PLATFORM INTERFACE
   ========================================= */

function updatePlatformUI() {

    const platforms =
        getSelectedPlatforms();

    const instagramOnly =
        Boolean(livePlatform(platforms));

    $('#cp-platform-hint').textContent =

        instagramOnly

            ? `${platformName(platforms[0])} automatic publishing is available.`

            : 'Choose one supported platform and post type to publish or schedule.';

    $('#publish-now').disabled =
        state.editorLocked ||
        !instagramOnly;

    $('#schedule-post').disabled =
        state.editorLocked ||
        !instagramOnly;
}


/* =========================================
   CHANGE POST TYPE
   ========================================= */

function changePostType() {

    if (
        state.busy ||
        state.editorLocked
    ) {
        return;
    }

    const form = $('#post-form');

    const nextType =
        form.elements.post_type.value;

    if (
        !POST_TYPES[nextType] ||
        nextType === state.postType
    ) {
        return;
    }

    const hasMedia =
        state.media.length > 0 ||
        state.files.length > 0;

    if (hasMedia) {

        const confirmed = confirm(

            'Changing the post type requires ' +

            'removing the current media from this editor. ' +

            'Your original uploaded files will remain in storage. ' +

            'Continue?'
        );

        if (!confirmed) {

            form.elements.post_type.value =
                state.postType;

            updatePostTypeUI();

            return;
        }

        state.media = [];

        state.files = [];

        $('#post-media').value = '';
    }

    state.fileValidationId++;

    state.postType = nextType;

    clearEditorNotice();

    updatePostTypeUI();

    renderMedia();
}


/* =========================================
   EDITOR LOCK
   ========================================= */

function setEditorLocked(locked) {

    state.editorLocked = locked;

    const form = $('#post-form');

    form.querySelectorAll(

        'input, textarea, select, fieldset, ' +

        '#save-draft, #schedule-post, #publish-now, ' +

        '[data-media-remove], [data-file-remove]'

    ).forEach(element => {

        element.disabled = locked;
    });

    updatePostTypeUI();
}


/* =========================================
   OPEN EDITOR
   ========================================= */

function openEditor(id = null) {

    if (
        state.busy ||
        $('#post-dialog').open
    ) {
        return;
    }

    const form = $('#post-form');

    form.reset();

    clearEditorNotice();

    state.fileValidationId++;

    state.media = [];

    state.files = [];

    const post =
        state.posts.find(
            item => item.id === id
        );

    if (id && !post) {
        return;
    }

    state.postType =
        inferPostType(post);

    form.elements.id.value =
        post?.id || '';

    form.elements.title.value =
        post?.title || '';

    form.elements.caption.value =
        post?.caption || '';

    form.elements.link_url.value =
        post?.link_url || '';

    form.elements.post_type.value =
        state.postType;

    form.querySelectorAll('[name=platform]')
        .forEach(input => {

            input.checked = post

                ? Boolean(
                    post.platforms?.includes(
                        input.value
                    )
                )

                : input.value === 'instagram';
        });

    if (post?.scheduled_at) {

        const date =
            new Date(post.scheduled_at);

        form.elements.publish_date.value =
            isoDate(date);

        form.elements.publish_time.value =
            `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

    } else {

        form.elements.publish_date.value = '';

        form.elements.publish_time.value = '';
    }

    state.media =
        (post?.media || [])
            .map(media => ({ ...media }));

    $('#post-media').value = '';

    $('#post-dialog-title').textContent =

        post

            ? editable(post)

                ? 'Edit Post'

                : 'View Post'

            : 'Create Post';

    setEditorLocked(
        !editable(post)
    );

    renderMedia();

    $('#post-dialog').showModal();

    if (post?.publish_error) {

        editorNotice(
            (post.facebook_publish_error || post.publish_error),
            true
        );

    } else if (
        post?.status === 'publishing'
    ) {

        editorNotice(

            (post.instagram_publish_attempted_at || post.facebook_publish_attempted_at)

                ? 'Publication awaiting confirmation. Do not publish again.'

                : 'The platform is processing this publication.'
        );
    }
}


/* =========================================
   VALIDATE MEDIA COLLECTION
   ========================================= */

function validateMediaCollection(
    items,
    postType,
    requireMinimum = true
) {

    const config =
        POST_TYPES[postType];

    if (!config) {

        throw new Error(
            'Invalid post type.'
        );
    }

    if (
        requireMinimum &&
        items.length < config.minItems
    ) {

        throw new Error(

            `${config.label} requires at least ` +

            `${config.minItems} media file(s).`
        );
    }

    if (
        items.length > config.maxItems
    ) {

        throw new Error(

            `${config.label} supports a maximum of ` +

            `${config.maxItems} media file(s).`
        );
    }

    if (
        items.some(
            item =>
                !config.kinds.includes(item.kind)
        )
    ) {

        throw new Error(
            `Invalid media type for ${config.label}.`
        );
    }
}


/* =========================================
   FILE SELECTION
   ========================================= */

async function validateSelectedFiles() {

    if (
        state.busy ||
        state.editorLocked
    ) {
        return;
    }

    const input = $('#post-media');

    const files = [...input.files];

    input.value = '';

    if (!files.length) return;

    const validationId =
        ++state.fileValidationId;

    const postType =
        state.postType;

    const platforms =
        getSelectedPlatforms();

    const post =
        getCurrentPost();

    if (
        post &&
        post.created_by !== state.user.id
    ) {

        return editorNotice(

            'Only the original creator can add media to this post.',

            true
        );
    }

    state.busy = true;

    setEditorLocked(true);

    try {

        if (platforms.includes('instagram') && !livePlatform(['instagram'], postType)) throw new Error('This post type is not supported on Instagram.');
        if (live && postType === 'text' && !form.elements.caption.value.trim()) throw new Error('Enter the text of your post.');
        if (live && postType === 'link') {
            let url;
            try { url = new URL(form.elements.link_url.value.trim()); } catch { throw new Error('Enter a valid website URL.'); }
            if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Use an HTTP or HTTPS URL without credentials.');
        }
        const metadata =
            files.map(validateMedia);

        validateMediaCollection(

            [
                ...state.media,

                ...state.files.map(
                    item => item.metadata
                ),

                ...metadata
            ],

            postType,

            false
        );

        editorNotice(
            'Checking selected media...'
        );

        const validated = [];

        for (
            let index = 0;
            index < files.length;
            index++
        ) {

            const file = files[index];

            const item = metadata[index];

            let warnings = [];

            /* =============================
               VIDEO VALIDATION
               ============================= */

            for (const platform of platforms.filter(p => livePlatform([p], postType))) {
                if (item.kind !== 'video') continue;

                const prepared =
                    await prepareMediaForPlatform(
                        file,
                        platform,
                        postType
                    );

                warnings.push(...(prepared.warnings || []));
            }

            validated.push({

                file,

                metadata: item,

                warnings
            });
        }

        if (
            validationId !==
            state.fileValidationId
        ) {
            return;
        }

        state.files.push(
            ...validated
        );

        editorNotice(
            `${files.length} media file(s) added.`
        );

    } catch (error) {

        editorNotice(
            error.message,
            true
        );

    } finally {

        state.busy = false;

        setEditorLocked(
            !editable(getCurrentPost())
        );

        renderMedia();
    }
}


/* =========================================
   VALIDATE EXISTING INSTAGRAM MEDIA
   ========================================= */

function validateExistingInstagramMedia(
    media,
    postType,
    ownerId,
    platform
) {

    for (const item of media) {

        if (
            !platformReady(item, postType, platform)
        ) {

            throw new Error(

                `"${item.name}" is not prepared for ` +

                `${postTypeText(postType)}. ` +

                'Remove it and upload the original file again.'
            );
        }

        if (
            !validMediaOwnership(
                item,
                ownerId, platform
            )
        ) {

            throw new Error(
                'Media ownership does not match the post.'
            );
        }
    }
}


/* =========================================
   CLEAN UP UNSAVED MEDIA
   ========================================= */

async function cleanupUploads(mediaItems) {

    for (const media of mediaItems) {

        try {

            await deleteMedia(media);

        } catch (error) {

            console.error(
                'Media cleanup failed:',
                error
            );
        }
    }
}


/* =========================================
   SAVE / SCHEDULE / PUBLISH
   ========================================= */

async function save(action) {

    if (
        state.busy ||
        state.editorLocked
    ) {
        return;
    }

    const form = $('#post-form');

    if (!form.reportValidity()) {
        return;
    }

    const id =
        form.elements.id.value;

    const old =
        getCurrentPost();

    if (
        id &&
        (!old || !editable(old))
    ) {

        return editorNotice(
            'This post cannot be edited.',
            true
        );
    }

    const postType =
        state.postType;

    const platforms =
        getSelectedPlatforms();

    const files =
        state.files.map(
            item => item.file
        );

    const live =
        action !== 'draft';
    const platform = livePlatform(platforms, postType);

    const ownerId =
        old?.created_by ||
        state.user.id;

    let when = null;

    /* =====================================
       VALIDATE FORM
       ===================================== */

    try {

        if (!platforms.length) {

            throw new Error(
                'Select at least one platform.'
            );
        }

        if (
            !form.elements.title.value.trim()
        ) {

            throw new Error(
                'Enter a title.'
            );
        }

        if (
            live &&
            !platform
        ) {

            throw new Error(

                'Automatic publishing currently supports ' +

                'one supported Instagram or Facebook platform.'
            );
        }

        if (
            files.length &&
            ownerId !== state.user.id
        ) {

            throw new Error(

                'Only the original creator can replace ' +

                'or add media to this post.'
            );
        }

        if (platforms.includes('instagram') && !livePlatform(['instagram'], postType)) throw new Error('This post type is not supported on Instagram.');
        if (live && postType === 'text' && !form.elements.caption.value.trim()) throw new Error('Enter the text of your post.');
        if (live && postType === 'link') {
            let url;
            try { url = new URL(form.elements.link_url.value.trim()); } catch { throw new Error('Enter a valid website URL.'); }
            if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Use an HTTP or HTTPS URL without credentials.');
        }
        const metadata =
            files.map(validateMedia);

        validateMediaCollection(

            [
                ...state.media,
                ...metadata
            ],

            postType,

            live
        );

        if (live) {

            validateExistingInstagramMedia(
                state.media,
                postType,
                ownerId, platform
            );
        }

        /* =================================
           SCHEDULE VALIDATION
           ================================= */

        if (action === 'scheduled') {

            const date =
                form.elements.publish_date.value;

            const time =
                form.elements.publish_time.value;

            const publicationDate =
                new Date(`${date}T${time}`);

            if (

                !date ||

                !time ||

                !Number.isFinite(
                    publicationDate.getTime()
                ) ||

                publicationDate.getTime() <= Date.now()

            ) {

                throw new Error(

                    'Choose a future publication date and time.'
                );
            }

            when =
                publicationDate.toISOString();
        }

    } catch (error) {

        return editorNotice(
            error.message,
            true
        );
    }

    /* =====================================
       CONFIRM IMMEDIATE PUBLICATION
       ===================================== */

    if (
        action === 'publish' &&

        !confirm(

            `Publish this ${postTypeText(postType)} ` +

            `to ${platformName(platform)} now?`
        )
    ) {
        return;
    }

    /* =====================================
       DATABASE PAYLOAD
       ===================================== */

    const payload = {

        title:
            form.elements.title.value.trim(),

        caption:

            postType === 'story' &&
            Boolean(platform)

                ? ''

                : form.elements.caption.value.trim(),

        platforms,

        post_type:
            postType,

        link_url:
            form.elements.link_url.value.trim() ||
            null,

        status:

            action === 'scheduled'

                ? 'scheduled'

                : 'draft',

        scheduled_at:
            when
    };

    if (!id) {

        payload.created_by =
            state.user.id;
    }

    state.busy = true;

    setEditorLocked(true);

    let uploaded = [];

    let savedId = null;

    let databaseWriteStarted = false;

    try {

        /* =================================
           UPLOAD MEDIA
           ================================= */

        if (files.length) {

            editorNotice(
                'Preparing and uploading media...'
            );

            uploaded =
                await uploadMultipleMedia(

                    files,

                    platforms,

                    postType
                );
        }

        let media = [

            ...state.media,

            ...uploaded
        ];

        /* =================================
           FINAL INSTAGRAM VALIDATION
           ================================= */

        if (live) {

            validateMediaCollection(
                media,
                postType,
                true
            );

            validateExistingInstagramMedia(
                media,
                postType,
                ownerId, platform
            );

            media = media.map(item => ({

                ...item,

                path:
                    platformPath(item, platform)
            }));

            if (

                action === 'scheduled' &&

                new Date(when).getTime() <= Date.now()

            ) {

                throw new Error(

                    'The selected publication time has passed. ' +

                    'Choose a new time.'
                );
            }
        }

        payload.media = media;

        /* =================================
           SAVE POST
           ================================= */

        editorNotice('Saving post...');

        databaseWriteStarted = true;

        const result = id

            ? await supabase

                .from('social_posts')

                .update({

                    ...payload,

                    updated_at:
                        new Date().toISOString()
                })

                .eq('id', id)

                .eq('status', old.status)

                .eq('updated_at', old.updated_at)

                .is('facebook_post_id', null)
                .is('facebook_video_id', null)
                .is('facebook_publish_attempted_at', null)
                .is('instagram_media_id', null)

                .is('instagram_container_id', null)

                .is(
                    'instagram_publish_attempted_at',
                    null
                )

                .select('id')

            : await supabase

                .from('social_posts')

                .insert(payload)

                .select('id');

        if (result.error) {

            throw result.error;
        }

        savedId =
            result.data?.[0]?.id;

        if (!savedId) {

            // A confirmed empty result means
            // the update did not affect a row.

            databaseWriteStarted = false;

            throw new Error(

                'The post changed or could not be saved. ' +

                'Reopen the post.'
            );
        }

        state.media = media;

        state.files = [];

        $('#post-dialog').close();

        /* =================================
           PUBLISH NOW
           ================================= */

        if (action === 'publish') {

            notify(
                `Publishing to ${platformName(platform)}...`
            );

            await publishNow(savedId, platform);

        } else {

            notify(

                action === 'scheduled'

                    ? `Post scheduled for automatic ${platformName(platform)} publication.`

                    : 'Draft saved.'
            );
        }

    } catch (error) {

        /* =================================
           SAFE UPLOAD CLEANUP
           ================================= */

        if (
            !savedId &&
            !databaseWriteStarted
        ) {

            await cleanupUploads(uploaded);
        }

        const message =

            savedId

                ? `Post saved. ${error.message}`

                : databaseWriteStarted

                    ? `Save could not be confirmed. ${error.message} Check the planner before trying again.`

                    : `Unable to save: ${error.message}`;

        editorNotice(
            message,
            true
        );

        // Avoid duplicate inserts if the
        // database response was uncertain.

        if (
            databaseWriteStarted &&
            !savedId &&
            $('#post-dialog').open
        ) {

            $('#post-dialog').close();

            notify(message, true);
        }

    } finally {

        try {

            await load();

        } catch (error) {

            notify(
                `Refresh failed: ${error.message}`,
                true
            );
        }

        state.busy = false;

        const current =
            getCurrentPost();

        setEditorLocked(
            current
                ? !editable(current)
                : false
        );

        renderMedia();
    }
}


/* =========================================
   PUBLISH NOW
   ========================================= */

async function publishNow(postId, platform) {

    const {
        data: sessionData,
        error: sessionError
    } = await supabase.auth.getSession();

    if (
        sessionError ||
        !sessionData.session
    ) {

        throw new Error(
            'Sign in again before publishing.'
        );
    }

    const { data, error } =
        await supabase.functions.invoke(

            `${platform}-publisher`,

            {

                headers: {

                    Authorization:

                        `Bearer ${sessionData.session.access_token}`
                },

                body: {

                    post_id:
                        postId,

                    confirm_publish:
                        true
                }
            }
        );

    /* =====================================
       PUBLICATION ERROR
       ===================================== */

    if (
        error ||
        !data?.success
    ) {

        let message =

            data?.error ||

            error?.message ||

            'Publication could not be confirmed.';

        if (error?.context?.json) {

            try {

                const detail =
                    await error.context.json();

                message =

                    detail.error ||

                    detail.message ||

                    message;

            } catch {
                // Preserve original error.
            }
        }

        throw new Error(

            `${message} ` +

            'Check the post status before trying again.'
        );
    }

    /* =====================================
       MEDIA STILL PROCESSING
       ===================================== */

    if (

        data.pending === true ||

        data.status === 'publishing'

    ) {

        notify(

            `${platformName(platform)} is processing your media. ` +

            'The scheduler will continue automatically.'
        );

        return;
    }

    /* =====================================
       CONFIRMED PUBLICATION
       ===================================== */

    if (data.status === 'published') {

        notify(

            `Post published successfully on ${platformName(platform)}.`
        );

        return;
    }

    notify(

        'Publication status could not be confirmed. ' +

        'Check the post before trying again.',

        true
    );
}


/* =========================================
   DELETE POST
   ========================================= */

async function removePost(id) {

    const post =
        state.posts.find(
            item => item.id === id
        );

    if (

        state.busy ||

        !post ||

        !editable(post) ||

        !confirm(

            `Permanently delete "${post.title}" from the planner?`
        )

    ) {

        return;
    }

    state.busy = true;

    try {

        const { data, error } =
            await supabase

                .from('social_posts')

                .delete()

                .eq('id', id)

                .eq('status', post.status)

                .eq('updated_at', post.updated_at)

                .is('facebook_post_id', null)
                .is('facebook_video_id', null)
                .is('facebook_publish_attempted_at', null)
                .is('instagram_media_id', null)

                .is('instagram_container_id', null)

                .is(
                    'instagram_publish_attempted_at',
                    null
                )

                .select('id');

        if (
            error ||
            !data?.length
        ) {

            throw new Error(

                error?.message ||

                'Post changed or deletion was not permitted.'
            );
        }

        notify(

            'Post deleted. Uploaded media files remain in storage.'
        );

        await load();

    } catch (error) {

        notify(
            `Delete failed: ${error.message}`,
            true
        );

    } finally {

        state.busy = false;
    }
}


/* =========================================
   CLOSE EDITOR
   ========================================= */

function closeEditor() {

    if (state.busy) {
        return;
    }

    state.fileValidationId++;

    $('#post-dialog').close();

    state.files = [];

    state.media = [];

    $('#post-media').value = '';
}


/* =========================================
   EVENT LISTENERS
   ========================================= */

function bind() {

    /* =====================================
       CREATE POST
       ===================================== */

    [
        '#new-post',
        '#new-post-top'
    ].forEach(selector => {

        $(selector).addEventListener(

            'click',

            () => openEditor()
        );
    });


    /* =====================================
       CLOSE EDITOR
       ===================================== */

    $('#close-post').addEventListener(
        'click',
        closeEditor
    );

    $('#cancel-post').addEventListener(
        'click',
        closeEditor
    );

    $('#post-dialog').addEventListener(

        'cancel',

        event => {

            event.preventDefault();

            closeEditor();
        }
    );


    /* =====================================
       POST TYPE
       ===================================== */

    document.querySelectorAll(
        '[name=post_type]'
    ).forEach(input => {

        input.addEventListener(
            'change',
            changePostType
        );
    });


    /* =====================================
       PLATFORM SELECTION
       ===================================== */

    document.querySelectorAll(
        '[name=platform]'
    ).forEach(input => {

        input.addEventListener(

            'change',

            () => {

                clearEditorNotice();

                updatePostTypeUI();

                renderMedia();
            }
        );
    });


    /* =====================================
       PUBLICATION ACTIONS
       ===================================== */

    $('#publish-now').addEventListener(

        'click',

        () => save('publish')
    );

    $('#save-draft').addEventListener(

        'click',

        () => save('draft')
    );

    $('#post-form').addEventListener(

        'submit',

        event => {

            event.preventDefault();

            save('scheduled');
        }
    );


    /* =====================================
       MEDIA INPUT
       ===================================== */

    $('#post-media').addEventListener(

        'change',

        validateSelectedFiles
    );


    /* =====================================
       CALENDAR NAVIGATION
       ===================================== */

    $('#prev-month').addEventListener(

        'click',

        () => {

            state.month = new Date(

                state.month.getFullYear(),

                state.month.getMonth() - 1,

                1
            );

            renderCalendar();
        }
    );

    $('#next-month').addEventListener(

        'click',

        () => {

            state.month = new Date(

                state.month.getFullYear(),

                state.month.getMonth() + 1,

                1
            );

            renderCalendar();
        }
    );

    $('#today-month').addEventListener(

        'click',

        () => {

            state.month = new Date(

                new Date().getFullYear(),

                new Date().getMonth(),

                1
            );

            renderCalendar();
        }
    );


    /* =====================================
       FILTER POSTS
       ===================================== */

    $('#post-filter').addEventListener(

        'change',

        renderList
    );


    /* =====================================
       SWITCH VIEW
       ===================================== */

    document.querySelectorAll('[data-view]')
        .forEach(button => {

            button.addEventListener(

                'click',

                () => {

                    state.view =
                        button.dataset.view;

                    render();
                }
            );
        });


    /* =====================================
       DYNAMIC BUTTONS
       ===================================== */

    document.addEventListener(

        'click',

        event => {

            const open =
                event.target.closest('[data-open]');

            if (open) {

                openEditor(
                    open.dataset.open
                );

                return;
            }

            const remove =
                event.target.closest('[data-remove]');

            if (remove) {

                removePost(
                    remove.dataset.remove
                );

                return;
            }

            if (
                state.busy ||
                state.editorLocked ||
                !$('#post-dialog').open
            ) {
                return;
            }

            /* =============================
               REMOVE EXISTING MEDIA
               ============================= */

            const media =
                event.target.closest(
                    '[data-media-remove]'
                );

            if (media) {

                state.media.splice(

                    Number(
                        media.dataset.mediaRemove
                    ),

                    1
                );

                renderMedia();

                return;
            }

            /* =============================
               REMOVE PENDING FILE
               ============================= */

            const file =
                event.target.closest(
                    '[data-file-remove]'
                );

            if (file) {

                state.files.splice(

                    Number(
                        file.dataset.fileRemove
                    ),

                    1
                );

                renderMedia();
            }
        }
    );


    /* =====================================
       MOBILE SIDEBAR
       ===================================== */

    $('#planner-menu-toggle').addEventListener(

        'click',

        () => {

            $('.admin-sidebar')
                .classList.toggle('open');
        }
    );
}


/* =========================================
   AUTOMATIC REFRESH
   ========================================= */

function startAutoRefresh() {

    setInterval(async () => {

        if (

            state.busy ||

            state.refreshing ||

            $('#post-dialog').open ||

            document.hidden

        ) {

            return;
        }

        state.refreshing = true;

        try {

            await load();

        } catch (error) {

            console.warn(

                'Planner refresh failed:',

                error.message
            );

        } finally {

            state.refreshing = false;
        }

    }, 15000);
}


/* =========================================
   INITIALIZATION
   ========================================= */

async function init() {

    try {

        const session =
            await requireAuth();

        if (!session) {
            return;
        }

        state.user =

            session.user ||

            session?.data?.user;

        if (!state.user) {

            const { data, error } =
                await supabase.auth.getUser();

            if (error) {
                throw error;
            }

            state.user = data.user;
        }

        if (!state.user) {

            throw new Error(
                'You must be signed in.'
            );
        }

        bind();

        await load();

        startAutoRefresh();

    } catch (error) {

        notify(

            `Unable to initialize planner: ${error.message}`,

            true
        );
    }
}


init();
