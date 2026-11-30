import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { HttpExceptionFilter } from './http-exception.filter';

function host() {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  return {
    host: {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost,
    response,
  };
}

describe('HttpExceptionFilter', () => {
  const filter = new HttpExceptionFilter();

  it('does not expose Prisma query or schema details', () => {
    const { host: argumentsHost, response } = host();
    const error = new Prisma.PrismaClientKnownRequestError(
      'column secret_table.internal_value does not exist',
      { code: 'P2022', clientVersion: 'test' },
    );

    filter.catch(error, argumentsHost);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Permintaan database tidak valid.',
      error: 'Bad Request',
    });
    expect(JSON.stringify(response.json.mock.calls)).not.toContain(
      'secret_table',
    );
  });

  it('does not expose unexpected internal exception messages', () => {
    const { host: argumentsHost, response } = host();

    filter.catch(new Error('database password=very-secret'), argumentsHost);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
    expect(JSON.stringify(response.json.mock.calls)).not.toContain(
      'very-secret',
    );
  });

  it('preserves intentional HTTP validation errors', () => {
    const { host: argumentsHost, response } = host();

    filter.catch(new BadRequestException('Input tidak valid'), argumentsHost);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Input tidak valid',
      error: 'Bad Request',
    });
  });
});
