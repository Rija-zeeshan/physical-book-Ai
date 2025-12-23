import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';
import React from 'react';

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <Heading as="h1" className="hero__title">
              Physical AI & Humanoid Robotics
            </Heading>
            <p className="hero__subtitle">An Embodied Intelligence Guide</p>
            <p className="hero__description">
              Master the convergence of artificial intelligence and physical systems with this comprehensive textbook.
              Learn to build intelligent robotic systems that bridge the digital and physical worlds.
            </p>
            <Link
              className={clsx('button button--primary button--lg', styles.ctaButton)}
              to="/docs/intro">
              Browse Textbook
            </Link>
          </div>
          
        </div>
      </div>
    </header>
  );
}

type ModuleCardProps = {
  title: string;
  description: string;
  to: string;
  icon: string;
};

function ModuleCard({ title, description, to, icon }: ModuleCardProps) {
  return (
    <div className={styles.moduleCard}>
      <div className={styles.moduleIcon}>
        <span className={styles.icon}>{icon}</span>
      </div>
      <Heading as="h3" className={styles.moduleTitle}>
        {title}
      </Heading>
      <p className={styles.moduleDescription}>
        {description}
      </p>
      <Link className={styles.moduleLink} to={to}>
        Explore Module
      </Link>
    </div>
  );
}

function ModuleSection() {
  const modules = [
    {
      title: "Foundations",
      description: "Core concepts and prerequisites for understanding physical AI and robotics.",
      to: "/docs/intro",
      icon: "📚",
    },
    {
      title: "Module 1 - ROS2",
      description: "The Robotic Nervous System - Learn the fundamentals of ROS 2, the middleware that connects all components of robotic systems.",
      to: "/docs/module-1/intro",
      icon: "🔌",
    },
    {
      title: "Module 2 - Digital Twin",
      description: "Simulation Environments - Explore Gazebo and Unity for safe testing and development of robotic systems.",
      to: "/docs/module-2/intro",
      icon: "🌐",
    },
    {
      title: "Module 3 - AI Brain",
      description: "The AI-Robot Brain using NVIDIA Isaac - Discover how AI and perception systems give robots environmental awareness.",
      to: "/docs/module-3/intro",
      icon: "🧠",
    },
    {
      title: "Module 4 - VLA",
      description: "Vision-Language-Action integration - Master the combination of voice commands, AI planning, and robotic execution.",
      to: "/docs/module-4/intro",
      icon: "👁️",
    },
  ];

  return (
    <section className={styles.modulesSection}>
      <div className="container">
        <Heading as="h2" className={styles.modulesTitle}>
          Book Modules
        </Heading>
        <p className={styles.modulesSubtitle}>
          Explore the comprehensive learning path designed to build your expertise in Physical AI and Humanoid Robotics
        </p>
        <div className={styles.modulesGrid}>
          {modules.map((module, index) => {
            const key = module.title;
            return (
              <ModuleCard
                key={key}
                title={module.title}
                description={module.description}
                to={module.to}
                icon={module.icon}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={`Physical AI & Humanoid Robotics`}
      description="A comprehensive guide to robotics, AI, and embodied intelligence">
      <HomepageHeader />
      <main>
        <ModuleSection />
      </main>
    </Layout>
  );
}
