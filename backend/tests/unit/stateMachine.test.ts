import { describe, expect, it } from 'vitest';
import { ForbiddenError } from '../../src/errors/AppError.js';
import {
  projectRequestForActor,
  validateStatusTransition,
} from '../../src/modules/requests/stateMachine.js';

describe('Request state machine & address projection', () => {
  describe('validateStatusTransition', () => {
    it('allows valid lifecycle transitions for authorized actors', () => {
      expect(() => validateStatusTransition('PENDING', 'ACCEPTED', 'TECHNICIAN')).not.toThrow();
      expect(() => validateStatusTransition('PENDING', 'REJECTED', 'TECHNICIAN')).not.toThrow();
      expect(() => validateStatusTransition('PENDING', 'CANCELLED', 'CLIENT')).not.toThrow();
      expect(() => validateStatusTransition('ACCEPTED', 'IN_PROGRESS', 'TECHNICIAN')).not.toThrow();
      expect(() => validateStatusTransition('ACCEPTED', 'CANCELLED', 'CLIENT')).not.toThrow();
      expect(() =>
        validateStatusTransition('IN_PROGRESS', 'COMPLETED', 'TECHNICIAN'),
      ).not.toThrow();
    });

    it('rejects wrong actor role on valid state transition with 403 ForbiddenError', () => {
      expect(() => validateStatusTransition('PENDING', 'ACCEPTED', 'CLIENT')).toThrow(
        ForbiddenError,
      );
      expect(() => validateStatusTransition('PENDING', 'CANCELLED', 'TECHNICIAN')).toThrow(
        ForbiddenError,
      );
      expect(() => validateStatusTransition('IN_PROGRESS', 'COMPLETED', 'CLIENT')).toThrow(
        ForbiddenError,
      );
    });

    it('rejects invalid state jumps and terminal state exits with 409', () => {
      expect(() => validateStatusTransition('PENDING', 'COMPLETED', 'TECHNICIAN')).toThrow(
        /transición/i,
      );
      expect(() => validateStatusTransition('IN_PROGRESS', 'CANCELLED', 'CLIENT')).toThrow(
        /transición/i,
      );
      expect(() => validateStatusTransition('COMPLETED', 'IN_PROGRESS', 'TECHNICIAN')).toThrow(
        /transición/i,
      );
      expect(() => validateStatusTransition('REJECTED', 'ACCEPTED', 'TECHNICIAN')).toThrow(
        /transición/i,
      );
      expect(() => validateStatusTransition('CANCELLED', 'PENDING', 'CLIENT')).toThrow(
        /transición/i,
      );
    });
  });

  describe('projectRequestForActor (RN-012 / OAS-01)', () => {
    const baseRequest = {
      _id: { toString: () => '507f1f77bcf86cd799439011' },
      clientId: { toString: () => '507f1f77bcf86cd799439012' },
      technicianId: { toString: () => '507f1f77bcf86cd799439013' },
      serviceId: { toString: () => '507f1f77bcf86cd799439014' },
      description: 'Fuga de agua en el baño principal',
      location: {
        departmentCode: '11',
        municipalityCode: '11001',
        address: 'Calle 45 # 12-34 Apto 502',
      },
      createdAt: new Date('2026-11-27T10:00:00.000Z'),
      updatedAt: new Date('2026-11-27T10:05:00.000Z'),
    };

    it('hides exact address from TECHNICIAN while PENDING, REJECTED, or CANCELLED before acceptance', () => {
      for (const status of ['PENDING', 'REJECTED', 'CANCELLED'] as const) {
        const dto = projectRequestForActor(
          {
            ...baseRequest,
            status,
            statusHistory: [
              {
                status: 'PENDING',
                changedBy: baseRequest.clientId,
                changedAt: new Date('2026-11-27T10:00:00.000Z'),
              },
              ...(status !== 'PENDING'
                ? [
                    {
                      status,
                      changedBy: baseRequest.clientId,
                      changedAt: new Date('2026-11-27T10:01:00.000Z'),
                    },
                  ]
                : []),
            ],
          },
          'TECHNICIAN',
        );

        expect(dto.location.address).toBeUndefined();
        expect(dto.location).toEqual({
          departmentCode: '11',
          municipalityCode: '11001',
        });
      }
    });

    it('exposes exact address to TECHNICIAN once ACCEPTED is in statusHistory', () => {
      const dto = projectRequestForActor(
        {
          ...baseRequest,
          status: 'ACCEPTED',
          statusHistory: [
            {
              status: 'PENDING',
              changedBy: baseRequest.clientId,
              changedAt: new Date('2026-11-27T10:00:00.000Z'),
            },
            {
              status: 'ACCEPTED',
              changedBy: baseRequest.technicianId,
              changedAt: new Date('2026-11-27T10:02:00.000Z'),
            },
          ],
        },
        'TECHNICIAN',
      );

      expect(dto.location.address).toBe('Calle 45 # 12-34 Apto 502');
    });

    it('exposes exact address to CLIENT owner and authorized ADMIN in all states', () => {
      const pendingReq = {
        ...baseRequest,
        status: 'PENDING' as const,
        statusHistory: [
          {
            status: 'PENDING' as const,
            changedBy: baseRequest.clientId,
            changedAt: new Date('2026-11-27T10:00:00.000Z'),
          },
        ],
      };

      expect(projectRequestForActor(pendingReq, 'CLIENT').location.address).toBe(
        'Calle 45 # 12-34 Apto 502',
      );
      expect(projectRequestForActor(pendingReq, 'ADMIN').location.address).toBe(
        'Calle 45 # 12-34 Apto 502',
      );
    });
  });
});
