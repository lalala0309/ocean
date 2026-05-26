import { Bell, Search, UserCheck } from "lucide-react";

const TopbarAdmin = () => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-10 shadow-sm shadow-slate-100/50">
      {/* Ô tìm kiếm nhanh hệ thống */}
      <div className="flex items-center gap-3 w-96 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus-within:border-teal-500/50 focus-within:bg-white transition-all">
        <Search size={18} className="text-slate-400" />
        <input 
          type="text" 
          placeholder="Tìm kiếm nhanh hệ thống..." 
          className="bg-transparent text-sm w-full outline-none text-slate-700 placeholder-slate-400" 
        />
      </div>

      {/* Chuông thông báo & Hồ sơ Admin */}
      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl relative transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
        </button>
        <div className="h-8 w-[1px] bg-slate-200 mx-1" />
        
        <div className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center font-bold text-teal-600 text-sm">
            AD
          </div>
          <div className="text-left hidden md:block">
            <p className="text-sm font-bold leading-tight text-slate-800">Quản trị viên</p>
            <p className="text-xs text-slate-400 font-medium">admin@ocean.com</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopbarAdmin;