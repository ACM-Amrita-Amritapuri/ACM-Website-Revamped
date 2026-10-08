// theme.js
import { extendTheme } from "@chakra-ui/react";

const theme = extendTheme({
  styles: {
    global: {
      "html, body": {
        bg: "#0b1b34",
      },
      "::-webkit-scrollbar": {
        width: "8px",
      },
      "::-webkit-scrollbar-track": {
        background: "#0b1b34",
        borderRadius: "10px",
      },
      "::-webkit-scrollbar-thumb": {
        backgroundColor: "#c6dbe7",
        borderRadius: "10px",
        transition: "background-color 0.3s ease, width 0.3s ease",
      },
      "::-webkit-scrollbar-thumb:hover": {
        backgroundColor: "#c6dbe7",
        width: "12px",
      },
      "::-webkit-scrollbar-corner": {
        background: "#0b1b34",
      },
    },
  },
});

export default theme;
