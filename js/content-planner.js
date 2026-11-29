
import { supabase } from './services/supabase-client.js';
import { requireAuth } from './services/auth-guard.js';
import { validateMedia } from './services/media-processor.js';
import { uploadMultipleMedia } from './services/media-storage.js';

const $ = (s) => document.querySelector(s);

const state = {
    posts: [],
    month: new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
    ),
    view: 'calendar',
    media: [],
    user: null,
    busy: false
};

// ==========================================
// HELPERS
// ==========================================

const esc = (v) => String(v ?? '').replace(
    /[&<>"']/g,
    c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c])
);

const isoDate = d =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const localDateTime = s => s
    ? new Date(s).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
    })
    : 'Not scheduled';

const statusText = s => ({
    draft: 'Draft',
    scheduled: 'Scheduled',
    publishing: 'Publishing',
    published: 'Published',
    failed: 'Failed'
})[s] || s;

function notify(msg, error = false) {
    const n = $('#cp-notice');

    n.textContent = msg;
    n.hidden = false;
    n.classList.toggle('error', error);
}

// ==========================================
// STATISTICS
// ==========================================

function renderStats() {
    const counts = {
        draft: 0,
        scheduled: 0,
        publishing: 0,
        published: 0,
        failed: 0
    };

    state.posts.forEach(p => {
        if (p.status in counts) {
            counts[p.status]++;
        }
    });

    $('#cp-stats').innerHTML = Object.entries(counts)
        .map(([k, v]) => `
            <div class="cp-stat">
                <strong>${v}</strong>
                <span>${statusText(k)}</span>
            </div>
        `).join('');
}

// ==========================================
// CALENDAR
// ==========================================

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

    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first);

    start.setDate(start.getDate() - offset);

    let html = '';

    for (let i = 0; i < 42; i++) {
        const d = new Date(start);

        d.setDate(start.getDate() + i);

        const key = isoDate(d);
        const today = key === isoDate(new Date());

        const posts = state.posts.filter(p =>
            p.scheduled_at &&
            isoDate(new Date(p.scheduled_at)) === key
        );

        html += `
            <div class="cp-day
                ${d.getMonth() !== month.getMonth() ? 'outside' : ''}
                ${today ? 'today' : ''}">

                <div class="cp-date">
                    ${d.getDate()}
                </div>

                ${posts.map(p => `
                    <button
                        type="button"
                        class="cp-pill ${esc(p.status)}"
                        data-open="${esc(p.id)}"
                        title="${esc(p.title)}">
                        ${esc(p.title)}
                    </button>
                `).join('')}

            </div>
        `;
    }

    $('#cp-calendar').innerHTML = html;
}

// ==========================================
// POST PERMISSIONS
// ==========================================

const editable = p =>
    !p || (
        ['draft', 'scheduled'].includes(p.status) &&
        !p.instagram_media_id &&
        !p.instagram_container_id
    );

// ==========================================
// ALL POSTS
// ==========================================

function renderList() {
    const filter = $('#post-filter').value;

    const posts = state.posts.filter(p =>
        filter === 'all' || p.status === filter
    );

    $('#cp-post-list').innerHTML = posts.length
        ? posts.map(p => `
            <article class="cp-post">

                <div>
                    <h3>${esc(p.title)}</h3>

                    <p>
                        ${esc((p.platforms || []).join(' · '))}
                        · ${esc(statusText(p.status))}
                        · ${esc(localDateTime(p.scheduled_at))}
                    </p>

                    ${p.publish_error
                        ? `<p>${esc(p.publish_error)}</p>`
                        : ''
                    }
                </div>

                <div class="cp-post-actions">

                    <button
                        type="button"
                        data-open="${esc(p.id)}">
                        ${editable(p) ? 'Edit' : 'View'}
                    </button>

                    ${editable(p) ? `
                        <button
                            type="button"
                            data-remove="${esc(p.id)}">
                            Delete
                        </button>
                    ` : ''}

                </div>

            </article>
        `).join('')
        : `
            <div class="cp-empty">
                No posts found. Create your first post!
            </div>
        `;
}

// ==========================================
// RENDER
// ==========================================

function render() {
    renderStats();
    renderCalendar();
    renderList();

    $('#calendar-view').hidden =
        state.view !== 'calendar';

    $('#list-view').hidden =
        state.view !== 'list';

    document.querySelectorAll('[data-view]')
        .forEach(b => {
            b.classList.toggle(
                'selected',
                b.dataset.view === state.view
            );
        });
}

// ==========================================
// LOAD POSTS
// ==========================================

async function load() {
    const { data, error } = await supabase
        .from('social_posts')
        .select('*')
        .order('created_at', {
            ascending: false
        });

    if (error) throw error;

    state.posts = data || [];

    render();
}

// ==========================================
// MEDIA HELPERS
// ==========================================

function getInstagramPath(media) {
    return media?.versions?.instagram?.path ||
        media?.path ||
        '';
}

function isInstagramReady(media) {
    return (
        media?.kind === 'image' &&
        /\.jpe?g$/i.test(getInstagramPath(media))
    );
}

function getMediaDescription(media) {
    const descriptions = [];

    descriptions.push(
        media.kind === 'video'
            ? 'Video'
            : 'Image'
    );

    if (media.original?.type) {
        const originalFormat =
            media.original.type.split('/').pop();

        descriptions.push(
            originalFormat.toUpperCase()
        );
    }

    if (media.versions?.instagram?.converted) {
        descriptions.push('Instagram JPEG ready');
    } else if (isInstagramReady(media)) {
        descriptions.push('JPEG available');
    }

    return descriptions.join(' · ');
}

// ==========================================
// MEDIA LIST
// ==========================================

function renderMedia() {
    const root = $('#media-list');

    root.innerHTML = state.media.map((m, i) => `
        <div class="cp-media-item">

            <span>
                ${esc(m.name)}
                (${esc(getMediaDescription(m))})
            </span>

            <button
                type="button"
                data-media-remove="${i}"
                aria-label="Remove media">
                Remove
            </button>

        </div>
    `).join('');
}

// ==========================================
// POST EDITOR
// ==========================================

function openEditor(id = null) {
    if (state.busy) return;

    const f = $('#post-form');

    f.reset();

    $('#cp-editor-notice')?.remove();

    state.media = [];

    const p = state.posts.find(x => x.id === id);

    f.elements.id.value = p?.id || '';
    f.elements.title.value = p?.title || '';
    f.elements.caption.value = p?.caption || '';
    f.elements.link_url.value = p?.link_url || '';

    f.querySelectorAll('[name=platform]')
        .forEach(c => {
            c.checked = !!p?.platforms?.includes(c.value);
        });

    if (p?.scheduled_at) {
        const d = new Date(p.scheduled_at);

        f.elements.publish_date.value = isoDate(d);

        f.elements.publish_time.value =
            `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    } else {
        f.elements.publish_date.value = '';
        f.elements.publish_time.value = '';
    }

    state.media = (p?.media || [])
        .map(x => ({ ...x }));

    $('#post-media').value = '';

    $('#post-dialog-title').textContent =
        p
            ? editable(p)
                ? 'Edit Post'
                : 'View Post'
            : 'Create Post';

    renderMedia();

    setEditorLocked(!editable(p));

    $('#post-dialog').showModal();
}

// ==========================================
// UPLOAD MEDIA
// ==========================================

async function uploadFiles(platforms, files) {
    if (!files.length) {
        return [];
    }

    editorNotice(
        'Preparing and uploading media...'
    );

    return await uploadMultipleMedia(
        files,
        platforms
    );
}

// ==========================================
// EDITOR LOCK
// ==========================================

function setEditorLocked(locked) {
    const form = $('#post-form');

    form.querySelectorAll(
        'input, textarea, fieldset, #save-draft, #schedule-post, #publish-now, [data-media-remove]'
    ).forEach(el => {
        el.disabled = locked;
    });
}

// ==========================================
// EDITOR NOTIFICATIONS
// ==========================================

function editorNotice(message, error = false) {
    notify(message, error);

    let n = $('#cp-editor-notice');

    if (!n) {
        n = document.createElement('p');

        n.id = 'cp-editor-notice';
        n.setAttribute('role', 'status');

        const actions = $('#post-form')
            .querySelector('.cp-dialog-actions');

        if (actions) {
            actions.before(n);
        } else {
            $('#post-form').appendChild(n);
        }
    }

    n.textContent = message;
    n.classList.toggle('error', error);
}

// ==========================================
// SAVE, SCHEDULE AND PUBLISH
// ==========================================

async function save(action) {

    if (state.busy) return;

    const f = $('#post-form');

    if (!f.reportValidity()) return;

    const id = f.elements.id.value;

    const old = state.posts.find(p => p.id === id);

    if (id && (!old || !editable(old))) {
        return editorNotice(
            'This post cannot be edited.',
            true
        );
    }

    // Selected platforms

    const platforms = [
        ...f.querySelectorAll('[name=platform]:checked')
    ].map(x => x.value);

    if (!platforms.length) {
        return editorNotice(
            'Select at least one platform.',
            true
        );
    }

    // Selected files

    const files = [...$('#post-media').files];

    const live = action !== 'draft';

    let fileMetadata = [];

    try {
        fileMetadata = files.map(file =>
            validateMedia(file)
        );
    } catch (error) {
        return editorNotice(
            error.message,
            true
        );
    }

    const combined = [
        ...state.media,
        ...fileMetadata
    ];

    // ======================================
    // INSTAGRAM PUBLICATION VALIDATION
    // ======================================

    if (
        live &&
        (
            platforms.length !== 1 ||
            platforms[0] !== 'instagram' ||
            combined.length !== 1 ||
            combined[0].kind !== 'image'
        )
    ) {
        return editorNotice(
            'Automatic publishing currently supports Instagram only, with one PNG, JPG, JPEG or WebP image.',
            true
        );
    }

    // Existing media must already have
    // a compatible Instagram version.

    if (
        live &&
        !files.length &&
        !isInstagramReady(combined[0])
    ) {
        return editorNotice(
            'This image does not have an Instagram-compatible version. Remove it and upload the original image again.',
            true
        );
    }

    // ======================================
    // MEDIA OWNERSHIP
    // ======================================

    if (
        live &&
        !files.length
    ) {
        const path = getInstagramPath(
            combined[0]
        );

        const ownerId =
            old?.created_by || state.user.id;

        if (
            !path.startsWith(`${ownerId}/`) ||
            path.includes('..')
        ) {
            return editorNotice(
                'Image ownership does not match the post.',
                true
            );
        }
    }

    if (
        files.length &&
        old &&
        old.created_by !== state.user.id
    ) {
        return editorNotice(
            'Ask the original creator to replace the image, or create a new post.',
            true
        );
    }

    // ======================================
    // SCHEDULED PUBLICATION TIME
    // ======================================

    let when = null;

    if (action === 'scheduled') {

        const date = f.elements.publish_date.value;
        const time = f.elements.publish_time.value;

        const d = new Date(`${date}T${time}`);

        if (
            !date ||
            !time ||
            !Number.isFinite(d.getTime()) ||
            d.getTime() <= Date.now()
        ) {
            return editorNotice(
                'Choose a future publication date and time.',
                true
            );
        }

        when = d.toISOString();
    }

    // ======================================
    // CONFIRM IMMEDIATE PUBLICATION
    // ======================================

    if (
        action === 'publish' &&
        !confirm('Publish this post to Instagram now?')
    ) {
        return;
    }

    // ======================================
    // PREPARE DATABASE PAYLOAD
    // ======================================

    const payload = {
        title: f.elements.title.value.trim(),

        caption: f.elements.caption.value.trim(),

        platforms,

        link_url:
            f.elements.link_url.value.trim() || null,

        status:
            action === 'scheduled'
                ? 'scheduled'
                : 'draft',

        scheduled_at: when
    };

    if (!payload.title) {
        return editorNotice(
            'Enter a title.',
            true
        );
    }

    state.busy = true;

    setEditorLocked(true);

    let savedId = null;

    try {

        // ==================================
        // AUTOMATIC MEDIA PROCESSING
        // ==================================

        const uploaded = await uploadFiles(
            platforms,
            files
        );

        const media = [
            ...state.media,
            ...uploaded
        ];

        // ==================================
        // INSTAGRAM COMPATIBILITY
        // ==================================

        if (live) {

            if (
                media.length !== 1 ||
                !isInstagramReady(media[0])
            ) {
                throw new Error(
                    'Unable to prepare an Instagram-compatible image.'
                );
            }

            const instagramPath =
                getInstagramPath(media[0]);

            const ownerId =
                old?.created_by || state.user.id;

            if (
                !instagramPath.startsWith(`${ownerId}/`) ||
                instagramPath.includes('..')
            ) {
                throw new Error(
                    'Invalid Instagram media ownership.'
                );
            }

            // Preserve compatibility with the
            // existing Instagram Publisher.

            media[0] = {
                ...media[0],
                path: instagramPath
            };

            if (
                action === 'scheduled' &&
                new Date(when).getTime() <= Date.now()
            ) {
                throw new Error(
                    'The selected publication time has passed. Choose a new time.'
                );
            }
        }

        // ==================================
        // DATABASE MEDIA METADATA
        // ==================================

        payload.media = media;

        payload.post_type =
            media.length === 1 &&
            media[0].kind === 'image'
                ? 'image'
                : null;

        if (!id) {
            payload.created_by = state.user.id;
        }

        editorNotice('Saving post...');

        // ==================================
        // SAVE POST TO SUPABASE
        // ==================================

        const result = id
            ? await supabase
                .from('social_posts')
                .update({
                    ...payload,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id)
                .eq('status', old.status)
                .eq('updated_at', old.updated_at)
                .is('instagram_media_id', null)
                .is('instagram_container_id', null)
                .select('id')

            : await supabase
                .from('social_posts')
                .insert(payload)
                .select('id');

        if (result.error) {
            throw result.error;
        }

        savedId = result.data?.[0]?.id;

        if (!savedId) {
            throw new Error(
                'Post changed or save was not permitted. Reopen the post.'
            );
        }

        $('#post-dialog').close();

        // ==================================
        // PUBLISH NOW
        // ==================================

        if (action === 'publish') {

            notify('Publishing to Instagram…');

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
                    'instagram-publisher',
                    {
                        headers: {
                            Authorization:
                                `Bearer ${sessionData.session.access_token}`
                        },
                        body: {
                            post_id: savedId,
                            confirm_publish: true
                        }
                    }
                );

            if (error || !data?.success) {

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
                    } catch {}
                }

                throw new Error(
                    `${message} Check the post status before trying again.`
                );
            }

            notify(
                'Post published successfully on Instagram.'
            );

        } else {

            notify(
                action === 'scheduled'
                    ? 'Post scheduled for automatic Instagram publication.'
                    : 'Draft saved.'
            );
        }

    } catch (e) {

        editorNotice(
            `${savedId ? 'Post saved. ' : 'Unable to save: '}${e.message}`,
            true
        );

    } finally {

        try {
            await load();
        } catch (e) {
            notify(
                `Refresh failed: ${e.message}`,
                true
            );
        }

        state.busy = false;

        const currentPost = state.posts.find(
            p => p.id === f.elements.id.value
        );

        setEditorLocked(
            currentPost
                ? !editable(currentPost)
                : false
        );
    }
}

// ==========================================
// DELETE POST
// ==========================================

async function removePost(id) {

    const p = state.posts.find(x => x.id === id);

    if (
        state.busy ||
        !p ||
        !editable(p) ||
        !confirm(
            `Permanently delete "${p.title}" from the planner?`
        )
    ) {
        return;
    }

    state.busy = true;

    try {

        const { data, error } = await supabase
            .from('social_posts')
            .delete()
            .eq('id', id)
            .eq('status', p.status)
            .eq('updated_at', p.updated_at)
            .is('instagram_media_id', null)
            .is('instagram_container_id', null)
            .select('id');

        if (error || !data?.length) {
            throw new Error(
                error?.message || 'Not permitted'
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

// ==========================================
// FILE SELECTION VALIDATION
// ==========================================

function validateSelectedFiles() {
    const input = $('#post-media');

    const files = [...input.files];

    try {

        files.forEach(file => {
            validateMedia(file);
        });

        if (files.length) {

            const imageCount = files.filter(
                file => file.type.startsWith('image/')
            ).length;

            const videoCount = files.filter(
                file => file.type.startsWith('video/')
            ).length;

            let message =
                `${files.length} file(s) selected.`;

            if (imageCount) {
                message +=
                    ' Images will be prepared automatically for supported platforms.';
            }

            if (videoCount) {
                message +=
                    ' Automatic video publishing is not available yet.';
            }

            editorNotice(message);
        }

    } catch (error) {

        input.value = '';

        editorNotice(
            error.message,
            true
        );
    }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function bind() {

    // Create post

    ['#new-post', '#new-post-top']
        .forEach(s => {
            $(s).addEventListener(
                'click',
                () => openEditor()
            );
        });

    // Close editor

    $('#close-post').addEventListener(
        'click',
        () => {
            if (!state.busy) {
                $('#post-dialog').close();
            }
        }
    );

    $('#cancel-post').addEventListener(
        'click',
        () => {
            if (!state.busy) {
                $('#post-dialog').close();
            }
        }
    );

    // Publish now

    $('#publish-now').addEventListener(
        'click',
        () => save('publish')
    );

    // Prevent closing while saving

    $('#post-dialog').addEventListener(
        'cancel',
        e => {
            if (state.busy) {
                e.preventDefault();
            }
        }
    );

    // Save draft

    $('#save-draft').addEventListener(
        'click',
        () => save('draft')
    );

    // Schedule post

    $('#post-form').addEventListener(
        'submit',
        e => {
            e.preventDefault();
            save('scheduled');
        }
    );

    // Media input

    $('#post-media').setAttribute(
        'accept',
        '.png,.jpg,.jpeg,.webp,.mp4,.mov,image/png,image/jpeg,image/webp,video/mp4,video/quicktime'
    );

    $('#post-media').addEventListener(
        'change',
        validateSelectedFiles
    );

    // Previous month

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

    // Next month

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

    // Current month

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

    // Filter posts

    $('#post-filter').addEventListener(
        'change',
        renderList
    );

    // Calendar and list views

    document.querySelectorAll('[data-view]')
        .forEach(b => {

            b.addEventListener('click', () => {

                state.view = b.dataset.view;

                render();
            });
        });

    // Dynamic buttons

    document.addEventListener('click', e => {

        const open = e.target.closest('[data-open]');

        if (open) {
            openEditor(open.dataset.open);
        }

        const del = e.target.closest('[data-remove]');

        if (del) {
            removePost(del.dataset.remove);
        }

        const media = e.target.closest(
            '[data-media-remove]'
        );

        if (
            media &&
            !state.busy &&
            editable(
                state.posts.find(
                    p => p.id ===
                        $('#post-form').elements.id.value
                )
            )
        ) {

            state.media.splice(
                Number(media.dataset.mediaRemove),
                1
            );

            renderMedia();
        }
    });

    // Mobile sidebar

    $('#planner-menu-toggle').addEventListener(
        'click',
        () => {
            $('.admin-sidebar')
                .classList.toggle('open');
        }
    );
}

// ==========================================
// INITIALIZATION
// ==========================================

async function init() {

    try {

        const session = await requireAuth();

        if (!session) return;

        state.user =
            session.user ||
            session?.data?.user;

        if (!state.user) {

            const { data } =
                await supabase.auth.getUser();

            state.user = data.user;
        }

        if (!state.user) {
            throw new Error(
                'You must be signed in.'
            );
        }

        bind();

        await load();

        // Automatic status refresh

        let refreshing = false;

        setInterval(async () => {

            if (
                state.busy ||
                refreshing ||
                $('#post-dialog').open ||
                document.hidden
            ) {
                return;
            }

            refreshing = true;

            try {

                await load();

            } catch (e) {

                console.warn(
                    'Planner refresh failed',
                    e.message
                );

            } finally {

                refreshing = false;
            }

        }, 15000);

    } catch (e) {

        notify(
            `Unable to initialize planner: ${e.message}`,
            true
        );
    }
}

init();
