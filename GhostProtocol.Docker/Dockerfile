FROM node:24-alpine AS client
WORKDIR /client
COPY GhostProtocol.UI/package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY GhostProtocol.API/*.csproj GhostProtocol.API/
COPY GhostProtocol.Tests/*.csproj GhostProtocol.Tests/
RUN dotnet restore GhostProtocol.Tests
COPY GhostProtocol.API/ GhostProtocol.API/
COPY GhostProtocol.Tests/ GhostProtocol.Tests/
COPY GhostProtocol.UI/ GhostProtocol.UI/
COPY --from=client /client/node_modules GhostProtocol.UI/node_modules
RUN dotnet run --no-restore -c Release --project GhostProtocol.Tests \
    && dotnet publish GhostProtocol.API --no-restore -c Release -o /game /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /game .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "GhostProtocol.API.dll"]
