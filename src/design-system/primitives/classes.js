// Primitives take an optional `className` ("a b") so a section can hang its
// own layout and animation hooks on top of the shared look.
export function withClasses(element, className) {
  if (className) element.classList.add(...className.split(/\s+/).filter(Boolean));
  return element;
}
