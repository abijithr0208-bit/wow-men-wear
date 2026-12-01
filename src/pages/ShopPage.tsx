import React from 'react';
import { motion } from 'framer-motion';
import { ShopCollectionSection } from '../components/ShopCollectionSection';
import { usePageMeta } from '../hooks/usePageMeta';

interface ShopPageProps {
  newArrivalsOnly?: boolean;
}

export const ShopPage: React.FC<ShopPageProps> = ({ newArrivalsOnly = false }) => {
  usePageMeta(
    newArrivalsOnly
      ? "New Arrivals | WOW MEN'S WEAR"
      : "Shop Collection | WOW MEN'S WEAR",
    newArrivalsOnly
      ? "Explore the latest men's streetwear and graphic T-shirt arrivals from WOW MEN'S WEAR."
      : "Browse all 15 authentic men's streetwear jerseys and graphic T-shirts from WOW MEN'S WEAR."
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-[75vh] bg-ivory"
    >
      <ShopCollectionSection
        initialNewArrivalsOnly={newArrivalsOnly}
        heading={newArrivalsOnly ? 'New Arrivals' : 'Full Collection'}
        subheading={
          newArrivalsOnly
            ? 'Fresh drops straight onto the studio rail — oversized silhouettes, anime jerseys, and statement prints.'
            : 'Complete catalog of authentic WOW MEN’S WEAR garments. Toggle between On Hangers and On Models.'
        }
      />
    </motion.div>
  );
};
