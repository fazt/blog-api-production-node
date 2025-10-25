export abstract class BaseSeeder {
  abstract run(): Promise<void>;
  abstract clear(): Promise<void>;

  protected log(message: string): void {
    console.log(`[Seeder] ${message}`);
  }
}
