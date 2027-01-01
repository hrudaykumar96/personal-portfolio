export interface SocialLinks {
  facebook: string;
  instagram: string;
  telegram: string;
  whatsapp: string;
  linkedin: string;
  github: string;
}

export interface QualificationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  grade?: string;
  description?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location?: string;
  description: string;
}

export interface SkillItem {
  id: string;
  name: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialUrl?: string;
}

export interface PortfolioData {
  name: string;
  taglinePrefix: string;
  roles: string[];
  headline: string;
  aboutMe: string;
  email: string;
  mobile: string;
  location: string;
  gender: string;
  profileImageUrl: string;
  resumeUrl: string;
  socialLinks: SocialLinks;
  qualifications: QualificationItem[];
  experiences: ExperienceItem[];
  skills: SkillItem[];
  certifications: CertificationItem[];
  updatedAt?: string;
}
