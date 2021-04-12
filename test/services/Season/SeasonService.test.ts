import { Container, injectable } from 'inversify';
import { ISeasonService, SeasonService } from '../../../src/services/Season/SeasonService';
import { TYPES } from '../../../src/services/types';
import { Season } from '../../../src/models/db/Season/Season.type';

describe('SeasonService', () => {

    let seasonService: ISeasonService;

    const startDate = new Date(2021, 2, 7);
    const weekLength = 7;
    const testSeason = new Season({startDate, weekLength});

    beforeEach(async () => {

        @injectable()
        class MockMikroORM {
            em = {
                findOne: () => new Season(testSeason)
            }
        }

        const mockContainer = new Container();
        mockContainer.bind<ISeasonService>(TYPES.SeasonService).to(SeasonService);
        mockContainer.bind<MockMikroORM>(TYPES.ORM).toConstantValue(new MockMikroORM());

        seasonService = mockContainer.get(TYPES.SeasonService);
    });

    describe('getWeek', () => {
        
        test('pass', () => {
            expect(true).toBe(true);
        });

        it('should return week 1 when given date is equal to season start date', async () => {
            const elapsedDays = 0;

            const d = new Date(startDate);
            d.setDate(startDate.getDate() + elapsedDays);

            const week = await seasonService.getWeek(d);

            expect(week).toBe(0);
        });

        it('should return correct week based on weekLength and given date', async () => {
            const expectedWeek = 999;
            const elapsedDays = Math.floor(weekLength * (expectedWeek + 0.5));

            const d = new Date(startDate);
            d.setDate(startDate.getDate() + elapsedDays);

            const week = await seasonService.getWeek(d);

            expect(week).toBe(expectedWeek);
        });

        it('should return 0 when given date is before season start date', async () => {
            const elapsedDays = -1;

            const d = new Date(startDate);
            d.setDate(startDate.getDate() + elapsedDays);

            const week = await seasonService.getWeek(d);

            expect(week).toBe(0);
        });

    });
});