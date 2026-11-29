import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Chip, Note, Sheet } from '@/ui';

import { GalleryRow } from './GallerySection';

const FILTERS = ['Polecane', 'Postępy', 'Ciało', 'Zdrowie'];

export function GallerySheet() {
  const router = useRouter();
  const [selected, setSelected] = useState(FILTERS[0]);
  return (
    <Sheet title="Dodaj kartę" closeLabel="Zamknij" onClose={() => router.back()}>
      <GalleryRow>
        {FILTERS.map((label) => (
          <Chip
            key={label}
            label={label}
            isSelected={label === selected}
            onPress={() => setSelected(label)}
          />
        ))}
      </GalleryRow>
      <Note text="Polecane na podstawie tego, z czego korzystasz" />
    </Sheet>
  );
}
