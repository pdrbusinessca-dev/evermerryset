/**
 * Brand assets.
 *
 * Logo: "EverMerry_Canada_Logo_with_Maple_Leaf.png" (original preserved in
 * assets/originals/). The supplied file was fully opaque, with a grey/white
 * checkerboard drawn into the pixels rather than real transparency. Only that
 * baked-in background was removed (tools/remove-checkerboard-background.py)
 * and the empty margins trimmed; the artwork itself (lettering, star, ribbon,
 * bow, maple leaf, colours, proportions) is unchanged.
 * Replace this file with a true transparent export from the designer when available.
 */
export const logo = {
  src: "/images/brand/evermerry-canada-logo-transparent.png",
  width: 1259,
  height: 742,
  alt: "EverMerry Canada",
} as const;
