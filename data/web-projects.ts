// SAVED COPY of the web developer projects (the live links shown on the old portfolio).
// Nothing reads this file yet. It is kept safe so these links and descriptions are never lost,
// and can be attached to brand pages later.

export interface WebProject {
  title: string;
  description: string;
  url: string;
  needsWhiteBg?: boolean; // the live site has a transparent background, so preview it on white
}

export const webProjects: WebProject[] = [
  {
    title: 'Namkeen Flavor Forge',
    description: 'Flavor exploration platform for snack lovers',
    url: 'https://namkeen-flavor-forge.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Buy Now',
    description: 'Modern e-commerce product showcase',
    url: 'https://buy-now-six.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Logistics',
    description: 'Logistics and supply chain management platform',
    url: 'https://logistics-sand-kappa.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Logistics Pakistan',
    description: 'Supply chain and logistics management UI',
    url: 'https://logisitcspakistan.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Reel Score',
    description: 'Movie and entertainment scoring platform',
    url: 'https://reel-score.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Digital Hub',
    description: 'Digital services and agency frontend',
    url: 'https://digital-hub-alpha.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'AI Caption',
    description: 'AI-powered caption generation tool',
    url: 'https://ai-caption-five.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Anonymous Feedback',
    description: 'Secure and anonymous feedback collection platform',
    url: 'https://anonymousfeedback-kappa.vercel.app/',
    needsWhiteBg: true,
  },
  {
    title: 'Coffee Crumb Forge',
    description: 'Modern coffee shop and bakery platform',
    url: 'https://coffee-crumb-forge.lovable.app/',
    needsWhiteBg: true,
  },
];

// Other details from the old Web page, also kept here
export const webDeveloperProfile = {
  name: 'Hassan Mahmud',
  title: 'Web Developer',
  bio: "Building fast, responsive, and user-friendly web experiences using cutting-edge AI tools and creative design solutions. Let's bring your ideas to life with modern, premium craftsmanship.",
  expertise: ['Next.js', 'React', 'React Native', 'Firebase', 'Backend (middleware, validations)', 'Responsive designs'],
  email: 'hassanmahmood.4242@gmail.com',
  linkedin: 'https://www.linkedin.com/feed/',
};
