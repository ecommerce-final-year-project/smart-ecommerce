FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/Services/AuthService/AuthService.csproj", "src/Services/AuthService/"]
COPY ["src/Shared/SharedKernel/SharedKernel.csproj", "src/Shared/SharedKernel/"]
RUN dotnet restore "src/Services/AuthService/AuthService.csproj"

COPY src/Services/AuthService/ src/Services/AuthService/
COPY src/Shared/SharedKernel/ src/Shared/SharedKernel/
RUN dotnet publish "src/Services/AuthService/AuthService.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "AuthService.dll"]
