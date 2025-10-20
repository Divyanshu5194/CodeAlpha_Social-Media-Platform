let userId = null;
let userName = null;
let allPosts = new Map();

document.addEventListener('DOMContentLoaded', async () => {
    const session = await checkAuth();
    if (!session) return;

    userId = session.user.id;

    const feedButton = document.getElementById('feed-btn');
    const postsButton = document.getElementById('posts-btn');
    const profilesButton = document.getElementById('profiles-btn');
    const suggestionsButton = document.getElementById('suggestions-btn');
    const logoutButton = document.getElementById('logout-btn');
    const profileSection = document.getElementById('profile-section');
    const commentsModal = document.getElementById('comments-modal');
    const closeModalButton = document.getElementById('close-modal-btn');

    const navigationButtons = [feedButton, postsButton, profilesButton, suggestionsButton];
    const mainViews = [document.getElementById('feed-view'), document.getElementById('posts-view'), document.getElementById('profiles-view'), document.getElementById('suggestions-view')];

    const avatarIcon = `<div class="default-avatar h-full w-full"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5.121 17.804A10.965 10.965 0 0 1 12 15c2.47 0 4.786.82 6.879 2.804M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="12" cy="12" r="10" stroke-linecap="round" stroke-linejoin="round"></circle></svg></div>`;

    const getProfile = () => {
        fetch(`http://localhost:3000/users/profile/${userId}`)
            .then(response => response.ok ? response.json() : Promise.reject('Failed'))
            .then(user => {
                userName = user.username;
                profileSection.innerHTML = `<div class="h-8 w-8 rounded-full cursor-pointer header-icon"><div class="default-avatar h-full w-full !bg-transparent"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div></div>`;
            });
    };

    const setActiveButton = (activeButton) => {
        navigationButtons.forEach(button => button.classList.remove('border-black', 'text-black'));
        navigationButtons.forEach(button => button.classList.add('text-gray-500'));
        if (activeButton) {
            activeButton.classList.add('border-black', 'text-black');
            activeButton.classList.remove('text-gray-500');
        }
    };
    const showView = (view) => {
        mainViews.forEach(v => v.classList.add('hidden'));
        view.classList.remove('hidden');
    };
    const showFeedView = () => { showView(document.getElementById('feed-view')); setActiveButton(feedButton); getFeed(); };
    const showPostsView = () => { showView(document.getElementById('posts-view')); setActiveButton(postsButton); getPosts(); };
    const showProfilesView = () => { showView(document.getElementById('profiles-view')); setActiveButton(profilesButton); getProfiles(); };
    const showSuggestionsView = () => { showView(document.getElementById('suggestions-view')); setActiveButton(suggestionsButton); getSuggestions(); };

    const showUsers = (users, container) => {
        container.innerHTML = '';
        if (users.length === 0) {
            container.innerHTML = '<p class="text-center text-gray-500 col-span-full">No profiles found.</p>';
            return;
        }
        users.forEach(user => {
            const profileElement = document.createElement('div');
            const isMe = user.id === userId;
            let followHtml = '';
            if (!isMe) {
                if (user.is_followed_by_current_user) {
                    followHtml = `<button class="follow-btn mt-4 w-full bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg text-sm" data-user-id="${user.id}" data-action="unfollow">Following</button>`;
                } else {
                    followHtml = `<button class="follow-btn mt-4 w-full bg-blue-500 text-white font-semibold py-2 px-4 rounded-lg text-sm" data-user-id="${user.id}" data-action="follow">Follow</button>`;
                }
            }
            profileElement.className = 'bg-white border border-gray-300 rounded-lg p-6 flex flex-col items-center text-center shadow-sm';
            profileElement.innerHTML = `<div class="h-24 w-24 rounded-full mb-4">${avatarIcon}</div><p class="font-bold text-lg">${user.full_name}</p><p class="text-sm text-gray-500">@${user.username}</p><p class="text-sm text-gray-600 mt-2 h-10">${user.bio || ''}</p><div class="w-full mt-auto text-white">${followHtml}</div>`;
            container.appendChild(profileElement);
        });
    };

    const getFeed = () => fetchPosts(`http://localhost:3000/feed/${userId}`, document.getElementById('feed-container'));
    const getPosts = () => fetchPosts(`http://localhost:3000/posts`, document.getElementById('posts-container'));

    const fetchPosts = (url, container) => {
        fetch(url, { headers: { 'x-user-id': userId } })
            .then(response => response.ok ? response.json() : Promise.reject('Failed'))
            .then(posts => {
                posts.forEach(p => allPosts.set(p.id.toString(), p));
                showPosts(posts, container);
            }).catch(e => container.innerHTML = '<p class="text-center text-gray-500">Error loading posts.</p>');
    };

    const showPosts = (posts, container) => {
        container.innerHTML = '';
        if (!Array.isArray(posts) || posts.length === 0) {
            container.innerHTML = `<div class="text-center text-gray-500 py-10">${container.id === 'feed-container' ? 'Your feed is empty.' : 'No posts to show.'}</div>`;
            return;
        }
        posts.forEach(p => {
            const postElement = document.createElement('div');
            postElement.className = 'bg-white border border-gray-300 rounded-lg mb-6';
            postElement.setAttribute('data-post-id', p.id);
            const commentsString = p.comments.slice(0, 2).map(c => `<div class="flex items-start space-x-2"><div class="h-5 w-5 rounded-full mt-1 flex-shrink-0">${avatarIcon}</div><p class="text-sm"><span class="font-semibold">${c.users ? c.users.username : '...'}</span> ${c.content}</p></div>`).join('');
            const viewCommentsButton = p.comments.length > 2 ? `<button data-action="view-comments" class="text-sm text-gray-500 cursor-pointer">View all ${p.comments.length} comments</button>` : '';
            postElement.innerHTML = `<div class="flex items-center p-3 border-b border-gray-200"><div class="h-9 w-9 rounded-full">${avatarIcon}</div><p class="ml-3 font-semibold text-sm">${p.username}</p></div><div class="flex justify-center bg-gray-100"><img src="${p.image_url}" alt="Post image" class="max-h-[70vh] w-auto object-contain"></div><div class="p-4"><div class="flex items-center space-x-4 mb-2"><svg data-action="like" aria-label="Like" class="h-7 w-7 cursor-pointer" fill="${p.liked_by_user ? 'red' : 'none'}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg><svg aria-label="Comment" class="h-7 w-7 cursor-pointer" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg></div><p data-likes-count class="font-semibold text-sm mb-2">${p.like_count} likes</p><div class="comments-section mb-2 space-y-2"><p class="text-sm"><span class="font-semibold">${p.username}</span> ${p.caption}</p>${commentsString}${viewCommentsButton}</div><form class="comment-form flex border-t border-gray-200 pt-3 mt-3"><input type="text" class="w-full bg-transparent outline-none text-sm placeholder-gray-500" placeholder="Add a comment..."><button type="submit" class="text-blue-500 font-semibold text-sm hover:text-blue-700">Post</button></form></div>`;
            container.appendChild(postElement);
        });
    };
    const getProfiles = () => fetch(`http://localhost:3000/users`, { headers: { 'x-user-id': userId } }).then(res => res.json()).then(users => showUsers(users, document.getElementById('profiles-container')));
    const getSuggestions = () => fetch(`http://localhost:3000/suggestions/${userId}`).then(res => res.json()).then(users => {
        const container = document.getElementById('suggestions-container');
        container.innerHTML = '';
        users.forEach(user => {
            const element = document.createElement('div');
            element.className = 'flex items-center justify-between p-2';
            element.innerHTML = `<div class="flex items-center"><div class="h-10 w-10 rounded-full">${avatarIcon}</div><div class="ml-3"><p class="font-semibold text-sm">${user.username}</p><p class="text-xs text-gray-500">${user.full_name}</p></div></div><button class="follow-btn text-blue-500 font-semibold text-xs" data-user-id="${user.id}" data-action="follow">Follow </button>`;
            container.appendChild(element);
        });
    });

    const openComments = (postId) => {
        const postData = allPosts.get(postId);
        if (!postData) return;

        const commentsContainer = document.getElementById('modal-comments-container');
        commentsContainer.innerHTML = '';
        
        const captionElement = document.createElement('div');
        captionElement.className = 'flex items-start space-x-3 pb-3 border-b border-gray-100';
        captionElement.innerHTML = `<div class="h-9 w-9 rounded-full flex-shrink-0">${avatarIcon}</div><p class="text-sm mt-1"><span class="font-semibold">${postData.username}</span> ${postData.caption}</p>`;
        commentsContainer.appendChild(captionElement);

        postData.comments.forEach(c => {
            const commentElement = document.createElement('div');
            commentElement.className = 'flex items-start space-x-3';
            commentElement.innerHTML = `<div class="h-9 w-9 rounded-full flex-shrink-0">${avatarIcon}</div><p class="text-sm mt-1"><span class="font-semibold">${c.users.username}</span> ${c.content}</p>`;
            commentsContainer.appendChild(commentElement);
        });

        document.body.classList.add('no-scroll');
        commentsModal.classList.remove('hidden');
        setTimeout(() => {
            commentsModal.classList.remove('opacity-0');
            commentsModal.querySelector('.modal-content').classList.remove('scale-95', 'opacity-0');
        }, 10);
    };

    const closeComments = () => {
        document.body.classList.remove('no-scroll');
        commentsModal.classList.add('opacity-0');
        commentsModal.querySelector('.modal-content').classList.add('scale-95', 'opacity-0');
        setTimeout(() => commentsModal.classList.add('hidden'), 300);
    };

    const onPostClick = (event) => {
        const targetElement = event.target;
        const postElement = targetElement.closest('[data-post-id]');
        if (!postElement) return;
        const actionType = targetElement.closest('[data-action]')?.dataset.action;
        if (actionType === 'like') toggleLike(postElement, targetElement.closest('[data-action]'));
        if (actionType === 'view-comments') openComments(postElement.dataset.postId);
        if (targetElement.closest('.comment-form')) {
            event.preventDefault();
            submitComment(postElement, targetElement.closest('.comment-form'));
        }
    };
    const toggleLike = (postElement, likeButton) => {
        const postId = postElement.dataset.postId;
        const isLiked = likeButton.getAttribute('fill') === 'red';
        const urlPath = isLiked ? '/posts/unlike' : '/posts/like';
        const httpMethod = isLiked ? 'DELETE' : 'POST';
        likeButton.classList.add('like-animation');
        likeButton.addEventListener('animationend', () => likeButton.classList.remove('like-animation'), { once: true });
        fetch(`http://localhost:3000${urlPath}`, {
            method: httpMethod, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: userId, post_id: postId })
        }).then(response => {
            if (response.ok) {
                likeButton.setAttribute('fill', isLiked ? 'none' : 'red');
                const likesElement = postElement.querySelector('[data-likes-count]');
                let likesCount = parseInt(likesElement.textContent);
                likesElement.textContent = `${isLiked ? likesCount - 1 : likesCount + 1} likes`;
                const postInfo = allPosts.get(postId);
                postInfo.liked_by_user = !isLiked;
                postInfo.like_count = isLiked ? postInfo.like_count - 1 : postInfo.like_count + 1;
            }
        });
    };
    const submitComment = (postElement, formElement) => {
        const postId = postElement.dataset.postId;
        const inputElement = formElement.querySelector('input');
        const text = inputElement.value.trim();
        if (!text) return;
        fetch('http://localhost:3000/posts/comment', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: userId, post_id: postId, content: text })
        }).then(res => res.json()).then(() => {
            const commentsContainer = postElement.querySelector('.comments-section');
            const newCommentElement = document.createElement('div');
            newCommentElement.className = 'flex items-start space-x-2';
            newCommentElement.innerHTML = `<div class="h-5 w-5 rounded-full mt-1 flex-shrink-0">${avatarIcon}</div><p class="text-sm"><span class="font-semibold">${userName}</span> ${text}</p>`;
            commentsContainer.insertBefore(newCommentElement, commentsContainer.querySelector('[data-action="view-comments"]'));
            inputElement.value = '';
        });
    };
    const toggleFollow = (event) => {
        if (!event.target.classList.contains('follow-btn')) return;
        const followButton = event.target;
        const otherUserId = followButton.dataset.userId;
        const actionType = followButton.dataset.action;
        const urlPath = actionType === 'follow' ? '/follow' : '/unfollow';
        fetch(`http://localhost:3000${urlPath}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ follower_id: userId, following_id: otherUserId })
        }).then(res => res.json()).then(result => {
             if (result.message) {
                if (actionType === 'follow') {
                    followButton.textContent = 'Following';
                    followButton.dataset.action = 'unfollow';
                    followButton.classList.remove('text-white');
                    followButton.classList.add('bg-gray-200', 'text-gray-800');
                } else {
                    followButton.textContent = 'Follow';
                    followButton.dataset.action = 'follow';
                    followButton.classList.remove('bg-gray-200', 'text-gray-800');
                    followButton.classList.add('text-white','bg-blue-500');
                }
            }
        });
    };

    logoutButton.addEventListener('click', doSignout);
    feedButton.addEventListener('click', showFeedView);
    postsButton.addEventListener('click', showPostsView);
    profilesButton.addEventListener('click', showProfilesView);
    suggestionsButton.addEventListener('click', showSuggestionsView);
    document.querySelector('main').addEventListener('click', (e) => { onPostClick(e); toggleFollow(e); });
    document.querySelector('main').addEventListener('submit', onPostClick);
    closeModalButton.addEventListener('click', closeComments);
    commentsModal.addEventListener('click', (e) => { if (e.target === commentsModal) closeComments(); });

    getProfile();
    showPostsView();
});