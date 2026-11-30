import type { ReactElement } from 'react'
import Hero from '../components/Hero'
import HomeProjectsMarquee from '../components/HomeProjectsMarquee'
import HomeSkillsPreview from '../components/HomeSkillsPreview'
import HomeCredentialsPreview from '../components/HomeCredentialsPreview'
import HomeCommunityPreview from '../components/community/HomeCommunityPreview'
import About from '../components/About'
import HomeContactBanner from '../components/HomeContactBanner'

export default function HomePage(): ReactElement {
  return (
    <>
      <Hero />
      <HomeProjectsMarquee />
      <HomeSkillsPreview />
      <HomeCredentialsPreview />
      <HomeCommunityPreview />
      <About />
      <HomeContactBanner />
    </>
  )
}
