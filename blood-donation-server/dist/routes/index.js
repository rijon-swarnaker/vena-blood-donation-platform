import { Router } from 'express';
import { DonationRoutes } from '../modules/donation/donation.route.js';
import { FundsRoutes } from '../modules/fund/fund.route.js';
import { UserRoutes } from '../modules/user/user.route.js';
const router = Router();
const moduleRoutes = [
    {
        path: '/donations',
        route: DonationRoutes,
    },
    {
        path: '/funds',
        route: FundsRoutes,
    },
    {
        path: '/users',
        route: UserRoutes,
    }
];
moduleRoutes.forEach((route) => {
    router.use(route.path, route.route);
});
export default router;
