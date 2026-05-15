const SUPABASE_URL = CONFIG.SUPABASE_URL;
const SUPABASE_KEY = CONFIG.SUPABASE_KEY;

// supabase global object (from CDN)를 사용하여 클라이언트 생성
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// DOM Elements
const loginTabBtn = document.getElementById('loginTabBtn');
const signupTabBtn = document.getElementById('signupTabBtn');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const authMessage = document.getElementById('authMessage');

// Tab Switching
function switchToLogin() {
    loginTabBtn.classList.add('active');
    signupTabBtn.classList.remove('active');
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
    authMessage.textContent = '';
}

function switchToSignup() {
    signupTabBtn.classList.add('active');
    loginTabBtn.classList.remove('active');
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
    authMessage.textContent = '';
}

loginTabBtn.addEventListener('click', switchToLogin);
signupTabBtn.addEventListener('click', switchToSignup);

// Helper: Show Message
function showMsg(text, type = 'info') {
    authMessage.textContent = text;
    authMessage.className = `auth-message ${type}`;
}

// 회원가입 로직
signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const empId = document.getElementById('signupEmpId').value;
    const name = document.getElementById('signupName').value;
    const phone = document.getElementById('signupPhone').value;

    showMsg('가입 처리 중...', 'info');

    const { data, error } = await supabaseClient
        .from('users')
        .insert([{ emp_id: empId, name: name, phone: phone }])
        .select();

    if (error) {
        console.error(error);
        if (error.code === '23505') showMsg('이미 등록된 사번입니다.', 'error');
        else showMsg('회원가입 실패: ' + error.message, 'error');
    } else {
        showMsg('회원가입 성공! 로그인 해주세요.', 'success');
        setTimeout(() => switchToLogin(), 1500);
    }
});

// 로그인 로직
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const empId = document.getElementById('loginEmpId').value;
    const name = document.getElementById('loginName').value;

    showMsg('인증 중...', 'info');

    // 1. 사용자 존재 확인
    const { data: user, error: userError } = await supabaseClient
        .from('users')
        .select('*')
        .eq('emp_id', empId)
        .eq('name', name)
        .single();

    if (userError || !user) {
        showMsg('사번 또는 이름이 일치하지 않습니다.', 'error');
        return;
    }

    // 2. 로그인 이력 기록
    const { error: logError } = await supabaseClient
        .from('login_logs')
        .insert([{ user_id: user.id, emp_id: empId }]);

    if (logError) {
        console.warn('이력 기록 실패:', logError);
    }

    showMsg('로그인 성공! 대시보드로 이동합니다.', 'success');
    
    // 세션 정보 저장
    localStorage.setItem('nice_user', JSON.stringify(user));

    setTimeout(() => {
        window.location.href = 'nice_news.html';
    }, 1000);
});
