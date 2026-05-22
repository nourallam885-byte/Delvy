import { getBranches, getMenuData } from '@/lib/data-service';
import { BranchSelector } from '@/components/branch-selector';

export const revalidate = false; // Static generation

export default async function BranchSelectorPage() {
  const branches = await getBranches();
  let globalSettings = {};

  if (branches.length > 0) {
    // Ideally we should have a global settings doc, but reusing the first branch's settings as "Global" 
    // for the main page is the current logic.
    const { siteSettings } = await getMenuData(branches[0].id);
    globalSettings = siteSettings || {};
  }

  return (
    <BranchSelector branches={branches} globalSettings={globalSettings} />
  );
}
