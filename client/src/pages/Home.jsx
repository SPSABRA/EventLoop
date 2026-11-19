import HeroSection from '../components/HeroSection.jsx'
import CategorySection from '../components/CategorySection.jsx'
import FeaturedProductsSection from '../components/FeaturedProductsSection.jsx'
import HowItWorksSection from '../components/HowItWorksSection.jsx'
import SupplierCTA from '../components/SupplierCTA.jsx'
import {
  MARKETPLACE_CATEGORIES,
  FEATURED_PRODUCTS,
} from '../data/marketplaceData.js'

function Home() {
  return (
    <>
      <HeroSection />
      <CategorySection categories={MARKETPLACE_CATEGORIES} />
      <FeaturedProductsSection products={FEATURED_PRODUCTS} />
      <HowItWorksSection />
      <SupplierCTA />
    </>
  )
}

export default Home
