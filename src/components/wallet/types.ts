export interface AgeGateState {
    deployed: boolean;    
}

  export interface AgeGateClient {
    getState(): AgeGateState;
    deploy(currentYear: number): Promise<void>;
    readonly mode: "local" | "1am";
  }