const LogoIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    {/* U shape */}
    <path
      d="M8 6v12a8 8 0 0 0 16 0V6"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
    {/* Leaf sprouting from the right */}
    <path
      d="M24 6c0 0-2-1-4 1s-2 5-2 5s2 1 4-1s2-5 2-5Z"
      fill="currentColor"
    />
  </svg>
);

export default LogoIcon;
