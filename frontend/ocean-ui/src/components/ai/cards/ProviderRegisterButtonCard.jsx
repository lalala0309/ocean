export default function ProviderRegisterButtonCard({ data, onNavigate }) {
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => onNavigate(data.path)}
        className="w-full rounded-xl bg-[#2F416D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#243456]"
      >
        {data.buttonText || "Tiếp tục"}
      </button>
    </div>
  );
}