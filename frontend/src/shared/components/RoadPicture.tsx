/** Drawing used where a real road photo will go. */
export function RoadPicture({ damaged, className }: { damaged: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={damaged ? 'Drawing of a road with potholes and a crack' : 'Drawing of a repaired road'}>
      <rect width="640" height="400" fill="#cfe3ea" />
      <path d="M0 170q90-44 180-10t180-8 280 6v242H0z" fill="#7fa873" />
      <path d="M0 200h640v200H0z" fill="#93b57f" />
      <path d="M286 172h68l210 228H76z" fill={damaged ? '#6c6f70' : '#4b5154'} />
      <path d="M317 190h6l2 24h-10zM313 238h14l4 40h-22zM306 306h28l8 70h-44z" fill="#e9e6d8" opacity={damaged ? 0.45 : 1} />
      {damaged && (
        <g>
          <ellipse cx="244" cy="312" rx="58" ry="21" fill="#3b342c" />
          <ellipse cx="240" cy="307" rx="46" ry="14" fill="#574a3b" />
          <ellipse cx="398" cy="262" rx="32" ry="11" fill="#3b342c" />
          <path d="M344 224l16 22-8 18 26 34-6 22 30 46" fill="none" stroke="#2f2f2e" strokeWidth="5" />
        </g>
      )}
    </svg>
  )
}
