export const COMMAND_CONTEXTS = [
  'window',
  'editor',
  'fileTree',
  'tabs',
  'quickOpen',
  'palette',
  'search',
  'dialog',
] as const;

export type CommandContext = (typeof COMMAND_CONTEXTS)[number];

export type CommandHandler = (args?: unknown) => void | Promise<void>;

export interface CommandDefinition {
  id: string;
  title: string;
  category?: string;
  contexts?: readonly CommandContext[];
  showInPalette?: boolean;
  handler: CommandHandler;
}

export class CommandRegistry {
  private readonly commands = new Map<string, CommandDefinition>();

  register(command: CommandDefinition): () => void {
    if (this.commands.has(command.id)) {
      throw new Error(`Command already registered: ${command.id}`);
    }
    this.commands.set(command.id, command);

    return () => {
      if (this.commands.get(command.id) === command) {
        this.commands.delete(command.id);
      }
    };
  }

  get(id: string): CommandDefinition | undefined {
    return this.commands.get(id);
  }

  has(id: string): boolean {
    return this.commands.has(id);
  }

  list(): readonly CommandDefinition[] {
    return [...this.commands.values()];
  }

  isAvailableIn(id: string, context: CommandContext): boolean {
    const command = this.commands.get(id);
    if (!command) return false;
    return !command.contexts || command.contexts.includes(context);
  }

  async execute(id: string, args?: unknown): Promise<void> {
    const command = this.commands.get(id);
    if (!command) {
      throw new Error(`Unknown command: ${id}`);
    }
    await command.handler(args);
  }
}
