import React from 'react';


const Home = () => {
    return (
        <nav className="flex justify-between items-center px-10 py-5 bg-[#1E3A8A] shadow-xl border-b border-blue-800 sticky top-0 z-50">
            <div className="flex gap-4 items-center">
                <a
                    href="/login"
                    className="px-6 py-2 text-sm font-bold text-blue-100 hover:text-white border border-transparent hover:border-blue-400/50 rounded-full transition-all duration-200"
                >
                    Đăng nhập
                </a>
                <a
                    href="/register"
                    className="px-6 py-2.5 text-sm font-bold bg-white text-[#1E3A8A] rounded-full shadow-md hover:bg-blue-50 hover:shadow-blue-900/20 active:scale-95 transition-all duration-200"
                >
                    Đăng ký
                </a>
            </div>
        </nav>


    );
};

export default Home;