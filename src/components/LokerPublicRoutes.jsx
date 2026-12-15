import {lazy,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {publicPageKey,createPublicPageLoader,preparePublicPage} from '../utils/publicPageRoutes.mjs';
import {articleRequest} from '../utils/lokerArticlePath.mjs';

const pages={
 jobs:createPublicPageLoader(()=>import('../pages/LokerPublicJobs').then(m=>m.Jobs)),
 jobDetail:createPublicPageLoader(()=>import('../pages/LokerPublicJobDetail').then(m=>m.JobDetail)),
 articles:createPublicPageLoader(()=>import('../pages/LokerPublicArticles').then(m=>m.EditorialList)),
 articleDetail:createPublicPageLoader(()=>import('../pages/LokerPublicArticleDetail').then(m=>m.ArticleDetail)),
 cv:createPublicPageLoader(()=>import('../pages/LokerPublicCv').then(m=>m.CvBuilderPublic)),
 contact:createPublicPageLoader(()=>import('../pages/LokerPublicSupport').then(m=>m.Contact)),
 faq:createPublicPageLoader(()=>import('../pages/LokerPublicSupport').then(m=>m.FAQ)),
 legal:createPublicPageLoader(()=>import('../pages/LokerPublicLegal').then(m=>m.Legal)),
 affiliate:createPublicPageLoader(()=>import('../pages/HaloAffiliatePublic').then(m=>m.default)),
 pricing:createPublicPageLoader(()=>import('../pages/LokerDiscovery').then(m=>m.Pricing)),
 facet:createPublicPageLoader(()=>import('../pages/LokerDiscovery').then(m=>m.JobFacet)),
};
function route(loader){const Deferred=lazy(loader.load);return function PublicRoute(props){const [Page]=useState(()=>loader.current()||Deferred);return <Page {...props}/>;};}
export const Jobs=route(pages.jobs),JobDetail=route(pages.jobDetail),ArticleDetail=route(pages.articleDetail),CvBuilderPublic=route(pages.cv),Contact=route(pages.contact),FAQ=route(pages.faq),Legal=route(pages.legal),Pricing=route(pages.pricing),JobFacet=route(pages.facet),AffiliatePublic=route(pages.affiliate);
const EditorialList=route(pages.articles);
export function BlogList(){const {pathname,search}=useLocation();return articleRequest(pathname,search)?<ArticleDetail/>:<EditorialList/>;}
export function prepareInitialPublicRoute(location){return preparePublicPage(pages[publicPageKey(location.pathname,location.search)]);}
