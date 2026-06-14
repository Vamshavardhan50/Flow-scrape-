const fs = require('fs');
const files = [
  'web/app/(home-landing)/_components/Navbar.tsx',
  'web/app/(home-landing)/_components/Feature.tsx',
  'web/app/(home-landing)/_components/FeaturesGradient.tsx',
  'web/components/accernity-ui/CardHover.tsx'
];

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  
  // Strip hardcoded brown/beige Tailwind colors and replace with semantic variables
  content = content.replace(/text-\[#[0-9a-fA-F]{6}\]/g, 'text-foreground');
  content = content.replace(/group-hover:text-\[#[0-9a-fA-F]{6}\]/g, 'group-hover:text-primary');
  content = content.replace(/group-hover\/feature:text-\[#[0-9a-fA-F]{6}\]/g, 'group-hover/feature:text-primary');
  
  content = content.replace(/border-\[#[0-9a-fA-F]{6}\]/g, 'border-border');
  content = content.replace(/hover:border-\[#[0-9a-fA-F]{6}\]/g, 'hover:border-primary/50');
  content = content.replace(/group-hover\/feature:border-\[#[0-9a-fA-F]{6}\]/g, 'group-hover/feature:border-primary/50');
  
  content = content.replace(/bg-\[#[0-9a-fA-F]{6}\]/g, 'bg-muted/30');
  content = content.replace(/hover:bg-\[#[0-9a-fA-F]{6}\]/g, 'hover:bg-muted/50');
  content = content.replace(/bg-\[#[0-9a-fA-F]{6}\]\/95/g, 'bg-background/95');
  content = content.replace(/bg-\[#[0-9a-fA-F]{6}\]\/[0-9]+/g, 'bg-primary/10');
  
  content = content.replace(/from-\[#[0-9a-fA-F]{6}\]/g, 'from-background');
  content = content.replace(/via-\[#[0-9a-fA-F]{6}\]/g, 'via-muted/30');
  content = content.replace(/to-\[#[0-9a-fA-F]{6}\]/g, 'to-muted/10');
  
  content = content.replace(/stroke-\[#[0-9a-fA-F]{6}\]/g, 'stroke-primary');
  content = content.replace(/stroke-\[#[0-9a-fA-F]{6}\]\/[0-9]+/g, 'stroke-primary/50');
  content = content.replace(/fill-\[#[0-9a-fA-F]{6}\]\/[0-9]+/g, 'fill-primary/20');
  
  content = content.replace(/ring-\[#[0-9a-fA-F]{6}\]/g, 'ring-ring');

  fs.writeFileSync(f, content);
});
console.log('Fixed colors in components.');
