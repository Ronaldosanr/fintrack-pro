import { Request, Response, Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { listAuditLogs } from '../services/audit.service';

const router = Router();

router.use(authenticate, requireRole('gestor'));

router.get('/', (req: Request, res: Response) => {
  const rawLimit = Number(req.query.limit);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 100;
  const logs = listAuditLogs(limit);

  res.json({ logs });
});

export default router;
