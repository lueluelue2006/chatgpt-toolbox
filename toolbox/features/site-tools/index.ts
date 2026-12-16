import type { Feature } from '../../core/feature.ts';
import cleanLinks from './clean-links.ts';
import dots from './dots.ts';
import history from './history.ts';
import { toolCards } from './embedded.ts';
import branchTabs from './branch-tabs.ts';
import replyBar from './reply-bar.ts';
import sidebar from './sidebar.ts';
import search from './search.ts';

const siteTools: readonly Feature[] = [
  history,
  sidebar,
  search,
  dots,
  cleanLinks,
  replyBar,
  branchTabs,
  toolCards,
];
export default siteTools;
