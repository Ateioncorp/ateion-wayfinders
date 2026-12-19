/** The parts of Google's sign-in script that we use. */
interface Window {
  google?: {
    accounts: {
      id: {
        initialize: (options: {
          client_id: string;
          callback: (response: { credential: string }) => void;
        }) => void;
        renderButton: (
          parent: HTMLElement,
          options: { theme: "outline"; size: "large"; text: "continue_with"; width: number },
        ) => void;
      };
    };
  };
}
