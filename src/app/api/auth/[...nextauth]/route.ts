import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import axios from "axios";

const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        identifier: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          const res = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/auth/local`,
            {
              identifier: credentials?.identifier,
              password: credentials?.password,
            }
          );

          if (res.data?.jwt) {
            return {
              id: res.data.user.id,
              name: res.data.user.username,
              email: res.data.user.email,
              jwt: res.data.jwt,
            };
          }

          return null;
        } catch (error) {
          return null;
        }
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) token.jwt = user.jwt;
      return token;
    },
    async session({ session, token }) {
      (session as any).jwt = token.jwt;
      return session;
    },
  },

  pages: {
    signIn: "/login",
  },
});

export { handler as GET, handler as POST };
