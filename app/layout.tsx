import './style.css';
import type {ReactNode} from 'react';
import { Analytics } from '@vercel/analytics/next';

export const metadata={icons:{icon:'/assets/sematrix.png'},title:'Micron · Sematrix Employee Portal'};

export default function Layout({children}:{children:ReactNode}){
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}

