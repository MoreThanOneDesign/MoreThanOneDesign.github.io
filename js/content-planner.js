
import { supabase } from './services/supabase-client.js';
import { requireAuth } from './services/auth-guard.js';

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
// MEDIA LIST
// ==========================================

function renderMedia() {
    const root = $('#media-list');

    root.innerHTML = state.media.map((m, i) => `
        <div class="cp-media-item">

            <span>
                ${esc(m.name)} (${esc(m.kind)})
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
        p ? 'Edit Post' : 'Create Post';

    renderMedia();

    setEditorLocked(!editable(p));

    $('#post-dialog').showModal();
}

// ==========================================
// UPLOAD MEDIA
// ==========================================

async function uploadFiles() {
    const files = [...$('#post-media').files];
    const uploaded = [];

    for (const file of files) {

        if (!['image/', 'video/'].some(
            prefix => file.type.startsWith(prefix)
        )) {
            throw new Error(
                'Only image and video files are supported.'
            );
        }

        if (file.size > 50 * 1024 * 1024) {
            throw new Error(
                `${file.name} is larger than 50 MB.`
            );
        }

        const ext = (
            file.name.split('.').pop() || 'bin'
        )
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');

        const path =
            `${state.user.id}/${crypto.randomUUID()}.${ext}`;

        const { error } = await supabase.storage
            .from('social-media')
            .upload(path, file, {
                contentType: file.type,
                upsert: false
            });

        if (error) throw error;

        uploaded.push({
            path,
            name: file.name,
            kind: file.type.startsWith('video/')
                ? 'video'
                : 'image'
        });
    }

    return uploaded;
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

        $('#post-form')
            .querySelector('.cp-dialog-actions')
            .before(n);
    }

    n.textContent = message;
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

    const platforms = [
        ...f.querySelectorAll('[name=platform]:checked')
    ].map(x => x.value);

    if (!platforms.length) {
        return editorNotice(
            'Select at least one platform.',
            true
        );
    }

    const files = [...$('#post-media').files];

    const combined = [
        ...state.media,
        ...files.map(file => ({
            kind: file.type.startsWith('image/')
                ? 'image'
                : 'video',
            path: file.name,
            mime: file.type
        }))
    ];

    const live = action !== 'draft';

    // Instagram publishing validation

    if (
        live &&
        (
            platforms.length !== 1 ||
            platforms[0] !== 'instagram' ||
            combined.length !== 1 ||
            combined[0].kind !== 'image' ||
            !/\.jpe?g$/i.test(combined[0].path || '') ||
            (
                files.length &&
                files[0].type !== 'image/jpeg'
            )
        )
    ) {
        return editorNotice(
            'Publishing currently supports Instagram only, with one JPEG image.',
            true
        );
    }

    // Check media ownership

    if (
        live &&
        !files.length &&
        !combined[0].path.startsWith(
            `${old?.created_by || state.user.id}/`
        )
    ) {
        return editorNotice(
            'Image ownership does not match the post.',
            true
        );
    }

    if (
        live &&
        files.length &&
        old &&
        old.created_by !== state.user.id
    ) {
        return editorNotice(
            'Ask the original creator to replace the image, or create a new post.',
            true
        );
    }

    // Scheduled publication time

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

    // Confirm immediate publication

    if (
        action === 'publish' &&
        !confirm('Publish this post to Instagram now?')
    ) {
        return;
    }

    // Prepare database payload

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

        // Upload and combine media

        const media = [
            ...state.media,
            ...await uploadFiles()
        ];

        payload.media = media;

        payload.post_type =
            media.length === 1 &&
            media[0].kind === 'image'
                ? 'image'
                : null;

        if (!id) {
            payload.created_by = state.user.id;
        }

        // Save post to Supabase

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

        setEditorLocked(false);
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

        notify(
            `Delete failed: ${error?.message || 'Not permitted'}`,
            true
        );

        return;
    }

    notify(
        'Post deleted. Uploaded media files remain in storage.'
    );

    await load();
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
