// Slides (FR-7): each slide is a record with a rank in `records:slides`. The body of a slide is
// its own Tiptap field, so a move of a slide does not change its body.

/** The Tiptap field of the body of the slide `id`: the `field` of `createDovetail`. */
export function slideField(id: string): string {
  return `slide:${id}`
}
