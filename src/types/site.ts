export type Product = {
  id: string;
  title: string;
  brand: string;
  category: string;
  description: string;
  tags: string[];
  image: string;
  images?: string[];
  featured: boolean;
};

export type ContactInfo = {
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  weekdayHours: string;
  sundayHours: string;
  mapEmbedUrl: string;
  mapLink: string;
};

export type SiteContent = {
  products: Product[];
  brands: string[];
  categories: string[];
  aboutHtml: string;
  contact: ContactInfo;
};
