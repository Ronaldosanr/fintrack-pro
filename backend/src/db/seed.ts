import bcrypt from 'bcryptjs';
import { db } from './database';
import { UserRow } from '../types';

export function seedDatabase(): void {
  const findUserByEmail = db.prepare<[string], UserRow>(
    'SELECT * FROM users WHERE email = ?'
  );

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );

  let gestor = findUserByEmail.get('gestor@fintrack.local');
  if (!gestor) {
    const hash = bcrypt.hashSync('Senha@123', 10);
    insertUser.run('Ana Oliveira', 'gestor@fintrack.local', hash, 'gestor');
    gestor = findUserByEmail.get('gestor@fintrack.local');
  }

  let colaborador = findUserByEmail.get('user@fintrack.local');
  if (!colaborador) {
    const hash = bcrypt.hashSync('Senha@123', 10);
    insertUser.run('Carlos Silva', 'user@fintrack.local', hash, 'colaborador');
    colaborador = findUserByEmail.get('user@fintrack.local');
  }

  if (!gestor || !colaborador) {
    return;
  }

  const expenseCountRow = db
    .prepare<[], { count: number }>('SELECT COUNT(*) as count FROM expenses')
    .get();

  if (expenseCountRow && expenseCountRow.count === 0) {
    const insertExpense = db.prepare(`
      INSERT INTO expenses (
        user_id,
        title,
        category,
        amount,
        description,
        receipt_ref,
        status,
        payment_status,
        transaction_id,
        reviewed_by,
        reviewed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();

    const seedExpenses = [
      {
        userId: colaborador.id,
        title: 'Passagem Aérea São Paulo - Brasília',
        category: 'Viagem',
        amount: 1280.5,
        description: 'Deslocamento para reunião de alinhamento com cliente institucional.',
        receiptRef: 'nf-aerea-2026-001.pdf',
        status: 'aprovado',
        paymentStatus: 'pago',
        transactionId: 'TXN-SEED-1001',
        reviewedBy: gestor.id,
        reviewedAt: now,
      },
      {
        userId: colaborador.id,
        title: 'Hospedagem Hotel Central (2 diárias)',
        category: 'Hospedagem',
        amount: 890.0,
        description: 'Estadia durante conferência de arquitetura e segurança.',
        receiptRef: 'comprovante-hotel-central.pdf',
        status: 'aprovado',
        paymentStatus: 'nao_iniciado',
        transactionId: null,
        reviewedBy: gestor.id,
        reviewedAt: now,
      },
      {
        userId: colaborador.id,
        title: 'Almoço com Equipe de Engenharia',
        category: 'Alimentação',
        amount: 185.9,
        description: 'Almoço corporativo após entrega da sprint trimestral.',
        receiptRef: 'cupom-fiscal-restaurante-44.jpg',
        status: 'pendente',
        paymentStatus: 'nao_iniciado',
        transactionId: null,
        reviewedBy: null,
        reviewedAt: null,
      },
      {
        userId: colaborador.id,
        title: 'Transporte por Aplicativo (Aeroporto)',
        category: 'Transporte',
        amount: 74.3,
        description: 'Deslocamento aeroporto para escritório central.',
        receiptRef: 'recibo-corrida-9821.png',
        status: 'pendente',
        paymentStatus: 'nao_iniciado',
        transactionId: null,
        reviewedBy: null,
        reviewedAt: null,
      },
      {
        userId: gestor.id,
        title: 'Assinatura Ferramenta de Diagramas',
        category: 'Software',
        amount: 320.0,
        description: 'Licença mensal para documentação arquitetural da equipe.',
        receiptRef: 'invoice-diagram-pro-2026.pdf',
        status: 'rejeitado',
        paymentStatus: 'nao_iniciado',
        transactionId: null,
        reviewedBy: gestor.id,
        reviewedAt: now,
      },
    ];

    const insertMany = db.transaction(() => {
      for (const item of seedExpenses) {
        insertExpense.run(
          item.userId,
          item.title,
          item.category,
          item.amount,
          item.description,
          item.receiptRef,
          item.status,
          item.paymentStatus,
          item.transactionId,
          item.reviewedBy,
          item.reviewedAt
        );
      }

      const insertAudit = db.prepare(`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      insertAudit.run(
        gestor.id,
        'SYSTEM_SEED',
        'system',
        'init',
        JSON.stringify({
          message: 'Seed inicial de usuários e despesas carregado automaticamente',
          expensesCreated: seedExpenses.length,
        }),
        '127.0.0.1'
      );
    });

    insertMany();
  }
}
