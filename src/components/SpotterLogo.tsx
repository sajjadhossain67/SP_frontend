interface SpotterLogoProps {
  className?: string
}

export function SpotterLogo({ className = '' }: SpotterLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="8" cy="10" r="4.2" fill="#e84a5f" />
        <circle cx="8" cy="22" r="4.2" fill="#8ec7ce" />
        <circle cx="20" cy="22" r="4.2" fill="#ffffff" />
      </svg>
      <div className="leading-tight">
        <span className="block text-[17px] font-bold tracking-tight text-white lowercase">
          spotter
        </span>
        <span className="block text-[10px] font-medium tracking-wide text-teal-100/80">
          Weather-Aware Truck Routing
        </span>
      </div>
    </div>
  )
}
