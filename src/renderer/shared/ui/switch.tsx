export function Switch({ isOn, className, ...props }: React.ComponentProps<'button'> & { isOn: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      className={`group border-background-secondary relative flex h-6 w-12 cursor-pointer items-center justify-center rounded-full transition-colors duration-300 ${isOn ? 'bg-main-color' : 'bg-[#CCD0E4] dark:bg-zinc-500'} ${className ?? ''}`}
      {...props}
    >
      <div className={`absolute h-5 w-5 transform rounded-full bg-white p-1 transition-all duration-300 group-active:scale-90 ${isOn ? 'translate-x-3' : '-translate-x-3'} `} />
    </button>
  );
}
