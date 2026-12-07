FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["src/Services/OrderService/OrderService.csproj", "src/Services/OrderService/"]
COPY ["src/Shared/SharedKernel/SharedKernel.csproj", "src/Shared/SharedKernel/"]
RUN dotnet restore "src/Services/OrderService/OrderService.csproj"

COPY src/Services/OrderService/ src/Services/OrderService/
COPY src/Shared/SharedKernel/ src/Shared/SharedKernel/
RUN dotnet publish "src/Services/OrderService/OrderService.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "OrderService.dll"]
