const supabase = window.supabase.createClient(`https://ubpmixidtzticltkxbti.supabase.co`, `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVicG1peGlkdHp0aWNsdGt4YnRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4NDI3MDMsImV4cCI6MjA3NjQxODcwM30.eFWeamzhUot7N84XEKTecUUZ88EOibhib4pDU_5ETWE`);

async function doSignup(email, password, username, fullName) {
    try {
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: email,
            password: password,
        });

        if (authError) {
            return { success: false, message: authError.message };
        }
        
        if (!authData.user) {
             return { success: false, message: 'Signup failed. Please try again.' };
        }

        const response = await fetch('http://localhost:3000/create-profile', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                id: authData.user.id, 
                username: username, 
                full_name: fullName 
            }),
        });

        const profileData = await response.json();

        if (!response.ok) {

            return { success: false, message: profileData.error || 'Could not create user profile.' };
        }
        

        return { success: true, message: 'Success! User Created' };

    } catch (error) {
        return { success: false, message: 'Could not connect to the server.' };
    }
}

async function doSignin(email, password) {
    try {
        const { error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) {
            return { success: false, message: error.message };
        }
        
        return { success: true, message: null };

    } catch (error) {
        return { success: false, message: 'An unexpected error occurred.' };
    }
}
async function doSignout() {
    await supabase.auth.signOut();
    window.location.href = 'signin.html';
}

async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
        window.location.href = 'signin.html';
        return null;
    }
    
    return session;
}