/** Sea foam where the picture meets the sign-in panel: below it on phones, beside it on large screens. */
export function Shoreline() {
  return (
    <>
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 -bottom-px h-8 w-full lg:hidden">
        <path d="M0 14 Q50 -6 110 12 T220 12 T330 10 T400 12 V40 H0 Z" fill="#fff" opacity="0.4" />
        <path d="M0 28 Q60 8 130 26 T260 26 T400 22 V40 H0 Z" fill="#fff" />
      </svg>
      <svg viewBox="0 0 80 900" preserveAspectRatio="none" aria-hidden className="absolute inset-y-0 -right-px hidden h-full w-20 lg:block">
        <path d="M28 0 C28 70 6 100 6 170 S30 290 30 370 S10 510 10 590 S32 710 32 780 S16 860 16 900 H80 V0 Z" fill="#fff" opacity="0.25" />
        <path d="M46 0 C46 80 20 115 20 190 S46 310 46 395 S26 530 26 610 S48 725 48 795 S34 865 34 900 H80 V0 Z" fill="#fff" opacity="0.4" />
        <path d="M66 0 C66 90 38 130 38 210 S62 330 62 415 S44 550 44 630 S66 740 66 810 S52 870 52 900 H80 V0 Z" fill="#fff" />
      </svg>
    </>
  )
}
