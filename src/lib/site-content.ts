import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { SiteContent } from '@/types/site';

const initialContent: SiteContent = {
  products: [
    {
      id: 'hekam-heavy-duty-bag-closer',
      title: 'HEKAM Heavy Duty Bag Closer',
      brand: 'HEKAM',
      description: 'Built for closing jute, PP, HDPE, paper, and other bags with strong, reliable stitching.',
      tags: ['Bag Closer', 'Jute / PP / HDPE', 'Industrial'],
      image: '/products/hekam-bag-closer.png',
      featured: true,
    },
    {
      id: 'hekam-95t10-full-shuttle',
      title: 'HEKAM 95T10 Full Shuttle',
      brand: 'HEKAM',
      description: 'A dependable full-shuttle machine for smooth, precise stitching on light and heavy fabrics.',
      tags: ['Full Shuttle', 'Light & Heavy Fabrics'],
      image: '/products/hekam-95t10.png',
      featured: true,
    },
    {
      id: 'hekam-130k-zigzag',
      title: 'HEKAM 130K Zigzag',
      brand: 'HEKAM',
      description: 'A durable zigzag machine suited to sarees and light fabrics.',
      tags: ['Zigzag Stitch', 'Sarees & Light Fabrics'],
      image: '/products/hekam-130k.png',
      featured: true,
    },
    {
      id: 'hekam-link-half-shuttle',
      title: 'HEKAM Link Half Shuttle',
      brand: 'HEKAM',
      description: 'An easy-to-use household machine for fabrics such as cotton, silk, and denim.',
      tags: ['Half Shuttle', 'Household Use'],
      image: '/products/hekam-link.png',
      featured: true,
    },
    {
      id: 'hekam-highspeed-6150',
      title: 'HEKAM Highspeed 6150',
      brand: 'HEKAM',
      description: 'A high-speed industrial machine designed for smooth, precise, and durable stitching.',
      tags: ['High-Speed', 'Industrial'],
      image: '/products/hekam-6150.png',
      featured: true,
    },
    {
      id: 'jack-a10-plus',
      title: 'JACK A10+',
      brand: 'JACK',
      description: 'Premium computerized lockstitch machine with touchscreen, digital feeding, fabric sensor and Wi-Fi connectivity.',
      tags: ['Touchscreen', '300mm Arm', 'Wi-Fi'],
      image: '/products/a10.jpg',
      featured: false,
    },
    {
      id: 'jack-a5e',
      title: 'JACK A5E',
      brand: 'JACK',
      description: 'AI-powered direct-drive lockstitch machine with fabric adaptation, digital presser foot and automatic functions.',
      tags: ['AI Adaptation', 'Direct Drive', 'Large Workspace'],
      image: '/products/a5e.jpg',
      featured: false,
    },
    {
      id: 'jack-c5c',
      title: 'JACK C5C',
      brand: 'JACK',
      description: 'Intelligent high-speed overlock with smart feeding, automatic trimming and oil-free head technology.',
      tags: ['7,000 SPM', 'Oil-Free', 'Auto Trimmer'],
      image: '/products/c5c.png',
      featured: false,
    },
    {
      id: 'jack-h7',
      title: 'JACK H7',
      brand: 'JACK',
      description: 'Heavy-duty walking foot machine for leather, bags, upholstery and thick multi-layer materials.',
      tags: ['750W Motor', '4,500 SPM', 'Walking Foot'],
      image: '/products/h7.jpg',
      featured: false,
    },
    {
      id: 'jack-2030g',
      title: 'JACK 2030G',
      brand: 'JACK',
      description: 'Computerized heavy-duty lockstitch with synchronized top and bottom feeding for difficult materials.',
      tags: ['750W Servo', 'Dual Feed', 'Heavy Duty'],
      image: '/products/2030.jpg',
      featured: false,
    },
    {
      id: 'jack-w4s',
      title: 'JACK W4S',
      brand: 'JACK',
      description: 'Computerized flatbed interlock machine with automatic trimming and intelligent fabric feeding.',
      tags: ['Interlock', 'Auto Trim', 'Loop Detection'],
      image: '/products/w4s.jpg',
      featured: false,
    },
    {
      id: 'jack-781g',
      title: 'JACK 781G',
      brand: 'JACK',
      description: 'Electronic lockstitch buttonhole machine with servo motor and automatic trimming and foot lifting.',
      tags: ['Servo Motor', 'Precision', 'Automatic'],
      image: '/products/781.jpg',
      featured: false,
    },
    {
      id: 'jack-t3',
      title: 'JACK T3',
      brand: 'JACK',
      description: 'Heavy-duty straight knife fabric cutter with Swedish HSS blade, automatic sharpening and cooling.',
      tags: ['Fabric Cutter', 'HSS Blade', 'Cooling'],
      image: '/products/t3.jpg',
      featured: false,
    },
    {
      id: 'jack-f6',
      title: 'JACK F6',
      brand: 'JACK',
      description: 'High-speed direct-drive lockstitch machine offering smooth, low-noise and energy-efficient operation.',
      tags: ['Direct Drive', 'Low Noise', 'High Speed'],
      image: '/products/f6.jfif',
      featured: false,
    },
  ],
  contact: {
    address: 'Shop No. 150, 1st Floor, Shiromani Complex,\nBhupendra Road, Opp. Balaji Hanuman Temple,\nDiwanpara, Rajkot, Gujarat 360001',
    phone: '+91 95587 00774',
    whatsapp: '919558700774',
    email: 'Shreemsewingmachineco@gmail.com',
    instagram: 'https://www.instagram.com/shreem_sewing_machine?utm_source=qr&lqvp=dG44aWIxbTF3bzd2',
    weekdayHours: 'Monday - Saturday: 10:00 AM - 8:00 PM',
    sundayHours: 'Sunday: 11:00 AM - 6:00 PM',
    mapEmbedUrl: 'https://www.google.com/maps?q=Shop+No.+150,+1st+Floor,+Shiromani+Complex,+Bhupendra+Road,+Rajkot,+Gujarat+360001&output=embed',
    mapLink: 'https://google.com/maps?cid=1182569682666762813&g_mp=CiVnb29nbGUubWFwcy5wbGFjZXMudjEuUGxhY2VzLkdldFBsYWNlEAMYASAF',
  },
};

let initialization: Promise<void> | undefined;
let mutationQueue: Promise<void> = Promise.resolve();

export function getSiteDataDirectory() {
  return process.env.SITE_DATA_DIR?.trim() || join(process.cwd(), 'data');
}

function contentPath() {
  return join(getSiteDataDirectory(), 'site-content.json');
}

export async function getUploadsDirectory() {
  const directory = join(getSiteDataDirectory(), 'uploads');
  await mkdir(directory, { recursive: true });
  return directory;
}

async function initializeContentFile() {
  initialization ??= (async () => {
    const directory = getSiteDataDirectory();
    await mkdir(directory, { recursive: true });
    try {
      await readFile(contentPath());
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
        throw error;
      }

      try {
        await writeFile(contentPath(), `${JSON.stringify(initialContent, null, 2)}\n`, { flag: 'wx' });
      } catch (writeError) {
        if (!(writeError instanceof Error && 'code' in writeError && writeError.code === 'EEXIST')) {
          throw writeError;
        }
      }
    }
  })();

  return initialization;
}

export async function readSiteContent(): Promise<SiteContent> {
  await initializeContentFile();
  const contents = await readFile(contentPath(), 'utf8');

  try {
    const content = JSON.parse(contents) as SiteContent;
    return {
      ...content,
      products: content.products.map((product) => ({
        ...product,
        images: product.images?.length ? product.images : [product.image],
      })),
    };
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`The site content file at ${contentPath()} contains invalid JSON.`, { cause: error });
    }
    throw error;
  }
}

async function writeSiteContent(content: SiteContent) {
  const file = contentPath();
  const temporaryFile = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(content, null, 2)}\n`, 'utf8');
  try {
    await rename(temporaryFile, file);
  } finally {
    await rm(temporaryFile, { force: true });
  }
}

export async function updateSiteContent(
  update: (current: SiteContent) => SiteContent,
): Promise<SiteContent> {
  let updatedContent: SiteContent | undefined;
  const operation = mutationQueue.then(async () => {
    const current = await readSiteContent();
    updatedContent = update(current);
    await writeSiteContent(updatedContent);
  });
  mutationQueue = operation.catch(() => undefined);
  await operation;

  if (!updatedContent) {
    throw new Error('Site content update did not produce a result.');
  }
  return updatedContent;
}
