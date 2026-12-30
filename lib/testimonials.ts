// Member quotes for the home page. The section stays hidden until at least one quote is added.
// Use first names only, and get the member's permission (and a parent's for anyone under 18).
export type Testimonial = {
  quote: string;
  name: string;
  detail?: string;
};

export const TESTIMONIALS: Testimonial[] = [
  // { quote: "I launched my first product after the marketing class.", name: "Sam", detail: "Age 15, member since 2026" },
];
