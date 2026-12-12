import { Atelier } from '@/components/sections/Atelier';
import { Collection } from '@/components/sections/Collection';
import { Hero } from '@/components/sections/Hero';
import { Manifesto } from '@/components/sections/Manifesto';
import { VesselStage } from '@/components/fluid/vessel-stage';
import { HomeMotion } from '@/components/sections/HomeMotion';

export default function Home() {
  return (
    <main>
      <VesselStage />
      <HomeMotion />
      <Hero />
      <Manifesto />
      <Collection />
      <Atelier />
    </main>
  );
}
