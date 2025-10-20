const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;


const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);


app.post('/create-profile', async (req, res) => {
    const { id, username, full_name } = req.body;
    if (!id || !username || !full_name) {
        return res.status(400).json({ error: 'User ID, username, and full name are required.' });
    }

    try {
        const { data, error } = await supabaseAdmin
            .from('users')
            .insert({ id, username, full_name });

        if (error) throw error;

        res.status(201).json({ message: 'Profile created successfully' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



app.get('/posts', async (req, res) => {
    const currentUserId = req.headers['x-user-id'];
    try {
        let { data: posts, error: postsError } = await supabaseAdmin
            .from('posts')
            .select(`
                *,
                users (username),
                comments ( *, users (username) ),
                likes ( user_id )
            `)
            .order('created_at', { ascending: false });

        if (postsError) throw postsError;

        const formattedPosts = posts.map(post => ({
            ...post,
            username: post.users ? post.users.username : 'unknown',
            like_count: post.likes.length,
            liked_by_user: currentUserId ? post.likes.some(like => like.user_id === currentUserId) : false
        }));

        res.status(200).json(formattedPosts);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching posts.' });
    }
});


app.get('/feed/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        let { data: following, error: followingError } = await supabaseAdmin
            .from('followers')
            .select('following_id')
            .eq('follower_id', userId);

        if (followingError) throw followingError;

        const followingIds = following.map(f => f.following_id);

        if (followingIds.length === 0) {
            return res.status(200).json([]);
        }

        let { data: posts, error: postsError } = await supabaseAdmin
            .from('posts')
            .select(`
                *,
                users (username),
                comments ( *, users (username) ),
                likes ( user_id )
            `)
            .in('user_id', followingIds)
            .order('created_at', { ascending: false });

        if (postsError) throw postsError;

        const formattedPosts = posts.map(post => ({
            ...post,
            username: post.users ? post.users.username : 'unknown',
            like_count: post.likes.length,
            liked_by_user: post.likes.some(like => like.user_id === userId)
        }));

        res.status(200).json(formattedPosts);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching the feed.' });
    }
});



app.get('/users', async (req, res) => {
    const currentUserId = req.headers['x-user-id'];
    try {
        const { data: users, error } = await supabaseAdmin
            .from('users')
            .select('*, followers!followers_following_id_fkey(follower_id)');

        if (error) throw error;

        const usersWithFollowingStatus = users.map(user => ({
            ...user,
            is_followed_by_current_user: user.followers.some(follower => follower.follower_id === currentUserId)
        }));
        
        res.status(200).json(usersWithFollowingStatus);

    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching users.' });
    }
});

app.get('/suggestions/:currentUserId', async (req, res) => {
    const { currentUserId } = req.params;
    try {
        let { data: following, error: followingError } = await supabaseAdmin
            .from('followers')
            .select('following_id')
            .eq('follower_id', currentUserId);

        if (followingError) throw followingError;

        const followingIds = following.map(f => f.following_id);
        followingIds.push(currentUserId);

        const { data, error } = await supabaseAdmin
            .from('users')
            .select('*')
            .not('id', 'in', `(${followingIds.join(',')})`);

        if (error) throw error;
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching suggestions.' });
    }
});


app.get('/users/profile/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const { data, error } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();
        if (error) throw error;
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while fetching user profile.' });
    }
});




app.post('/follow', async (req, res) => {
    const { follower_id, following_id } = req.body;
    try {
        const { data, error } = await supabaseAdmin.from('followers').insert({ follower_id, following_id });
        if (error) throw error;
        res.status(201).json({ message: 'Followed successfully' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while following.' });
    }
});

app.post('/unfollow', async (req, res) => {
    const { follower_id, following_id } = req.body;
    try {
        const { data, error } = await supabaseAdmin.from('followers').delete().match({ follower_id, following_id });
        if (error) throw error;
        res.status(200).json({ message: 'Unfollowed successfully' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while unfollowing.' });
    }
});

app.post('/posts/like', async (req, res) => {
    const { user_id, post_id } = req.body;
    try {
        const { data, error } = await supabaseAdmin.from('likes').insert({ user_id, post_id });
        if (error) throw error;
        res.status(201).json({ message: 'Post liked' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while liking post.' });
    }
});

app.delete('/posts/unlike', async (req, res) => {
    const { user_id, post_id } = req.body;
    try {
        const { data, error } = await supabaseAdmin.from('likes').delete().match({ user_id, post_id });
        if (error) throw error;
        res.status(200).json({ message: 'Post unliked' });
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while unliking post.' });
    }
});

app.post('/posts/comment', async (req, res) => {
    const { user_id, post_id, content } = req.body;
    try {
        const { data, error } = await supabaseAdmin.from('comments').insert({ user_id, post_id, content }).select();
        if (error) throw error;
        res.status(201).json(data[0]);
    } catch (error) {
        res.status(500).json({ error: 'An error occurred while commenting.' });
    }
});


app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});