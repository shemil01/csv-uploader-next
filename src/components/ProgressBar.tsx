export default function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full bg-gray-200 rounded-full h-6 mt-4 relative overflow-hidden">
      <div
        className="bg-gradient-to-r from-blue-500 to-green-500 h-6 rounded-full transition-all duration-300 ease-out"
        style={{ width: `${value}%` }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-semibold text-gray-700 mix-blend-overlay">
          {value.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}